import test from "node:test";
import assert from "node:assert/strict";
import { Client } from "pg";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { perform } from "../lib/execution.ts";

const data = {
  source: "Bảng giá thử",
  asOf: "2026-01-01",
  mode: "Affiliate",
  audience: "Sinh viên",
  orders: 10,
  ads: 16000,
  products: [
    {
      name: "Bút",
      supplier: "Xưởng thử",
      price: 100000,
      rate: 10,
      other: 2000,
      terms: "Sau đối soát",
    },
  ],
};
const web = {
  site: "Cửa hàng",
  source: "Đề bài",
  audience: "Khách hàng",
  pages: ["Trang chủ", "Liên hệ"],
};
const retail = {
  ...data,
  mode: "Bán hàng",
  products: [
    {
      name: "Bút",
      supplier: "Xưởng thử",
      price: 100000,
      rate: 5,
      other: 2000,
      cost: 60000,
    },
  ],
};
const dbs = [];
let admin, app, worker, env;
const connect = async (connectionString) => {
  const db = new Client({ connectionString });
  await db.connect();
  dbs.push(db);
  return db;
};
const one = async (db, sql, ...args) => (await db.query(sql, args)).rows[0];
const work = async (
  w,
  op = "claim",
  ticket = null,
  payload = null,
  c = worker,
) =>
  (await one(c, "select studio.work($1,$2,$3,$4) x", w, op, ticket, payload)).x;
const launch = (args = ["worker.mjs", "--once"]) =>
  spawn(process.execPath, args, { env, stdio: "inherit" });
const tick = async () => assert.equal((await once(launch(), "exit"))[0], 0);
const create = async (input = data, priority = "normal") => {
  const { id: user, office_id: tenant } = await one(
    app,
    "select * from studio.me()",
  );
  assert.ok(user);
  const { id } = await one(
    app,
    "select studio.create_objective($1,$2,$3,$4,$5) id",
    tenant,
    randomUUID(),
    randomUUID(),
    input === web ? "web" : "business",
    input.mode ? { mode: input.mode, priority } : { priority },
  );
  const read = () =>
    one(app, "select * from studio.objectives where id=$1", id);
  const act = async (op) =>
    one(
      app,
      "select studio.advance_objective($1,$2,$3,$4,null)",
      tenant,
      id,
      (await read()).version,
      op,
    );
  const toggle = async (on = true) =>
    one(
      app,
      "select studio.set_auto($1,$2,$3,$4,$5,'fixture')",
      tenant,
      id,
      (await read()).version,
      on,
      input,
    );
  return { id, user, tenant, read, act, toggle };
};
async function login() {
  await app.query(
    "select set_config('studio.token',studio.authenticate($1,$2,'Lab'),false)",
    [randomUUID() + "@example.org", randomUUID()],
  );
}
test.before(async () => {
  assert.equal(process.env.STUDIO_TEST_DB, "isolated");
  admin = await connect(process.env.ADMIN_DATABASE_URL);
  app = await connect(process.env.DATABASE_URL);
  const url = new URL(process.env.DATABASE_URL);
  url.username = "studio_runner";
  url.password = randomUUID();
  await admin.query(
    "create role studio_runner login nosuperuser nobypassrls password '" +
      url.password +
      "' in role studio_worker",
  );
  env = {
    PATH: process.env.PATH,
    LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH,
    WORKER_DATABASE_URL: url.href,
  };
  worker = await connect(url.href);
});
test.after(async () => {
  for (const c of dbs) await c.end();
});
for (const [title, input, n] of [
  ["Affiliate", data, 8],
  ["Tự bán", retail, 8],
  ["Website", web, 5],
]) {
  test("Worker Node · " + title, async () => {
    await login();
    const { id, read, act, toggle } = await create(input);
    await assert.rejects(toggle());
    await act("approve");
    await toggle();
    await assert.rejects(act("start"));
    const proc = launch(["worker.mjs"]);
    try {
      for (let i = 0; i < n; i++) {
        let g;
        for (let j = 0; j < 100; j++) {
          g = await read();
          if (g.state === "review") break;
          await sleep(150);
        }
        assert.equal(
          g.state,
          "review",
          JSON.stringify([g.state, g.steps[i].error]),
        );
        assert.equal(g.position, i);
        const r = await one(
          app,
          "select * from studio.execution_runs where goal=$1 order by started desc limit 1",
          id,
        );
        assert.equal(r.origin, "fixture");
        assert.equal(r.status, "review");
        assert.ok(r.worker_id);
        if (i) assert.ok(r.parent);
        if (r.kind === "analysis")
          assert.match(
            r.result.text,
            input === data ? /64000 .*đơn\) 2/ : /314000 .*đơn\) 1/,
          );
        if (i === 0) {
          await sleep(2200);
          assert.equal((await read()).version, g.version);
        }
        await act("accept");
      }
      assert.equal((await read()).state, n === 5 ? "ready" : "done");
      assert.equal(
        (
          await one(
            app,
            "select enabled from studio.auto_queue where goal=$1",
            id,
          )
        ).enabled,
        false,
      );
    } finally {
      proc.kill("SIGTERM");
      await once(proc, "exit");
    }
  });
}
async function armed(input = data) {
  await login();
  const g = await create(input);
  await g.act("approve");
  await g.toggle();
  return g;
}
async function expire(g) {
  await admin.query(
    "update studio.auto_queue set lease=now()-interval '1 second' where goal=$1",
    [g.id],
  );
  await admin.query(
    "update studio.worker_pulse set beat=now()-interval '1 minute'",
  );
}
const release = (...ids) => Promise.all(ids.map((id) => work(id, "stop")));
test("Worker chỉ có RPC, hai tiến trình tranh một bước, trình duyệt đã đóng", async () => {
  const g = await armed();
  await assert.rejects(worker.query("select * from studio.execution_runs"), {
    code: "42501",
  });
  await assert.rejects(worker.query("select * from studio.auto_queue"), {
    code: "42501",
  });
  await assert.rejects(
    app.query("select studio.work(gen_random_uuid(),'claim')"),
    { code: "42501" },
  );
  await assert.rejects(
    worker.query("select studio.auto_move(null,null,1,'start',null,null)"),
    { code: "42501" },
  );
  const saved = app;
  await saved.end();
  dbs.splice(dbs.indexOf(saved), 1);
  await Promise.all([tick(), tick()]);
  app = await connect(process.env.DATABASE_URL);
  const { n } = await one(
    admin,
    "select count(*)::int n from studio.execution_runs where goal=$1 and status='review'",
    g.id,
  );
  assert.equal(n, 1);
});
test("Fencing sau lease, heartbeat, 3 lần, backoff và tắt tự động", async () => {
  const g = await armed(),
    w = randomUUID(),
    other = randomUUID();
  for (let i = 1; i <= 3; i++) {
    const job = await work(w);
    assert.equal(job.goal, g.id);
    assert.equal(await work(other), null);
    assert.equal(await work(w, "renew", job.ticket), true);
    await assert.rejects(g.act("submit"));
    await expire(g);
    const { result } = await perform(job);
    assert.equal(await work(w, "finish", job.ticket, result), null);
    assert.equal(await work(other), "timeout");
    assert.equal(await work(w), null);
    assert.equal((await g.read()).steps[0].attempts, i);
    await admin.query("update studio.auto_queue set due=now() where goal=$1", [
      g.id,
    ]);
  }
  assert.equal((await g.read()).state, "failed");
  assert.equal(await work(other), null);
  await release(w, other);
});
test("Tắt, tạm dừng, tiếp tục, hủy và kết quả cũ", async () => {
  const g = await armed(),
    w = randomUUID(),
    first = await work(w);
  await g.act("pause");
  assert.equal(await work(w), null);
  await g.act("resume");
  const second = await work(w);
  assert.notEqual(first.ticket, second.ticket);
  await g.toggle(false);
  assert.equal(await work(w, "renew", second.ticket), null);
  await g.act("retry");
  await g.toggle();
  const third = await work(w);
  await g.act("cancel");
  assert.equal(
    await work(w, "finish", third.ticket, (await perform(third)).result),
    null,
  );
  assert.equal((await g.read()).state, "cancelled");
  await release(w);
});
test("Chặn cả khi khôi phục membership, tài khoản, quyền và văn phòng", async () => {
  const w = randomUUID();
  for (const [table, key, off, on] of [
    ["office_memberships", "account_id", "status='revoked'", "status='active'"],
    [
      "office_memberships",
      "account_id",
      "role='manager',permissions=array['tools.use']",
      "role='workspace_owner',permissions='{}'",
    ],
    ["accounts", "id", "enabled=false", "enabled=true"],
    ["offices", "id", "enabled=false", "enabled=true"],
  ]) {
    const g = await armed(),
      job = await work(w);
    for (const change of [off, on])
      await admin.query(
        "update studio." + table + " set " + change + " where " + key + "=$1",
        [table === "offices" ? g.tenant : g.user],
      );
    assert.equal(await work(w, "renew", job.ticket), null);
    assert.equal((await g.read()).state, "failed");
    assert.equal(await work(w), null);
  }
  await release(w);
});
test("Thiếu dữ liệu, lỗi chất lượng, hạn mức và từ chối chéo văn phòng", async () => {
  const g = await armed(),
    w = randomUUID();
  const p = await connect(process.env.DATABASE_URL);
  await p.query(
    "select set_config('studio.token',studio.authenticate($1,$2,'Khác'),false)",
    [randomUUID() + "@example.org", randomUUID()],
  );
  assert.equal(
    (await p.query("select goal from studio.auto_queue")).rowCount,
    0,
  );
  await assert.rejects(
    p.query("select studio.set_auto($1,$2,1,false,null,null)", [
      g.tenant,
      g.id,
    ]),
  );
  await worker.query("set studio.execution_hour='1'");
  const job = await work(w);
  assert.equal(
    await work(w, "finish", job.ticket, {
      quality: "passed",
      kind: "market",
      text: "",
    }),
    "quality",
  );
  assert.equal((await g.read()).state, "failed");
  await g.act("retry");
  await g.toggle();
  assert.equal(await work(w), null);
  assert.equal(
    (
      await one(
        app,
        "select problem from studio.auto_queue where goal=$1",
        g.id,
      )
    ).problem,
    "quota",
  );
  await g.toggle(false);
  await worker.query("reset studio.execution_hour");
  const missing = await armed();
  const j = await work(w);
  assert.equal(
    await work(w, "fail", j.ticket, { error: "missing" }),
    "missing",
  );
  assert.equal((await missing.read()).state, "failed");
  await release(w);
});
test("Dừng tiến trình ở ranh giới nhận, thực thi, trước lưu và sau commit", async () => {
  for (const stage of ["claimed", "executing", "computed", "committed"]) {
    const g = await armed();
    const proc = launch([
      "--input-type=module",
      "-e",
      "import {runWorker} from './worker.mjs';await runWorker({once:true,checkpoint:s=>{if(s==='" +
        stage +
        "')process.kill(process.pid,'SIGKILL')}})",
    ]);
    const [, signal] = await once(proc, "exit");
    assert.equal(signal, "SIGKILL");
    if (stage !== "committed") {
      assert.equal((await g.read()).state, "running");
      await expire(g);
      await tick();
      await admin.query(
        "update studio.auto_queue set due=now() where goal=$1",
        [g.id],
      );
    }
    await tick();
    assert.equal((await g.read()).state, "review");
    assert.equal(
      (
        await one(
          admin,
          "select count(*)::int n from studio.execution_runs where goal=$1 and status='review'",
          g.id,
        )
      ).n,
      1,
    );
    await g.toggle(false);
  }
});
test("Ưu tiên trong văn phòng, công bằng giữa hai văn phòng, giới hạn 2 worker", async () => {
  await admin.query("update studio.worker_pulse set beat=now()-interval '1 minute'");
  await login();
  const a = await create(data, "normal"),
    b = await create(data, "high");
  for (const g of [a, b]) {
    await g.act("approve");
    await g.toggle();
  }
  const w = randomUUID(),
    w2 = randomUUID(),
    w3 = randomUUID();
  const high = await work(w);
  assert.equal(high.goal, b.id);
  const c = await armed(web);
  assert.equal(await work(w2, "renew", high.ticket), null);
  assert.equal(
    await work(w, "finish", high.ticket, (await perform(high)).result),
    "review",
  );
  const next = await work(w2);
  assert.equal(next.goal, c.id);
  assert.equal(await work(w3), null);
  assert.equal((await work(w)).goal, a.id);
  await admin.query(
    "update studio.offices set enabled=false where id=any($1::uuid[])",
    [[a.tenant, c.tenant]],
  );
  await release(w, w2, w3);
});
