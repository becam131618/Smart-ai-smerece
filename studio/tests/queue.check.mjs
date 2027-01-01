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
  assert.equal((await one(app, "select studio.dispatch_ready() ok")).ok, false);
  await admin.query("select studio.activate_dispatch(studio.runtime_epoch())");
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
  await admin.query(
    "update studio.worker_pulse set beat=now()-interval '1 minute'",
  );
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

test("02E · quyền kích hoạt, hồ sơ và giới hạn 10 mục tiêu tự động", async () => {
  for (const db of [app, worker]) {
    await assert.rejects(db.query("select studio.activate_dispatch('lab')"), {
      code: "42501",
    });
    await assert.rejects(db.query("select * from studio.dispatch_gate"), {
      code: "42501",
    });
  }
  await login();
  const all = [];
  for (let i = 0; i < 11; i++) {
    const g = await create(web);
    await g.act("approve");
    if (i === 10) await assert.rejects(g.toggle(), /quota/);
    else {
      await g.toggle();
      all.push(g);
    }
  }
  for (const g of all) await g.toggle(false);
});

test("02E · hai phiên tranh lượt 2.000, bảo toàn bàn giao, lịch sử và audit", async () => {
  const g = await armed(web);
  await tick();
  await g.act("accept");
  await g.toggle(false);
  const { tenant, id } = g;
  const original = await one(
    app,
    "select * from studio.execution_runs where goal=$1",
    id,
  );
  assert.equal(original.status, "approved");
  const audit = await one(
    admin,
    "select array_agg(id order by id) ids from studio.audit where office_id=$1",
    tenant,
  );
  // Synthetic historical volume only, outside the rolling hourly window.
  await admin.query(
    `insert into studio.execution_runs(id,office_id,goal,step,kind,staff,actor,tool,provider,input_version,task_version,origin,status,payload,started,finished)
   select gen_random_uuid(),office_id,goal,step,kind,staff,actor,tool,provider,0,n+100,origin,'failed','{}',now()-interval '2 hours',now()-interval '2 hours'
   from studio.execution_runs cross join generate_series(1,1998) n where id=$1`,
    [original.id],
  );
  const count = async () =>
    (
      await one(
        app,
        "select count(*)::int n from studio.execution_runs where office_id=$1",
        tenant,
      )
    ).n;
  assert.equal(await count(), 1999);
  const peer = await connect(process.env.DATABASE_URL);
  const token = await one(app, "select current_setting('studio.token') value");
  await peer.query("select set_config('studio.token',$1,false)", [token.value]);
  const h = await create(web);
  await h.act("approve");
  const commands = await Promise.all(
    [g, h].map(async (obj, i) => {
      const ticket = randomUUID(),
        version = (await obj.read()).version;
      const call = async (delta, op, input) =>
        one(
          i ? peer : app,
          "select studio.execute_step($1,$2,$3,$4,$5,$6) result",
          tenant,
          obj.id,
          version + delta,
          ticket,
          op,
          input,
        );
      return {
        obj,
        ticket,
        call,
        start: () => call(0, "run", { origin: "fixture", input: web }),
      };
    }),
  );
  const both = await Promise.allSettled(commands.map((c) => c.start()));
  const idx = both.findIndex((x) => x.status === "fulfilled");
  assert.notEqual(idx, -1);
  assert.equal(both[1 - idx].status, "rejected");
  const winner = commands[idx],
    loser = commands[1 - idx];
  const result = await perform(both[idx].value.result);
  assert.equal((await winner.call(1, "finish", result)).result, "review");
  await winner.obj.act("accept");
  assert.equal(await count(), 2000);
  await assert.rejects(loser.start(), /quota/);
  assert.equal((await loser.obj.read()).state, "ready");
  await loser.obj.toggle();
  await tick();
  assert.equal(
    (
      await one(
        app,
        "select problem from studio.auto_queue where goal=$1",
        loser.obj.id,
      )
    ).problem,
    "quota",
  );
  await loser.obj.toggle(false);
  assert.equal(await count(), 2000);
  assert.deepEqual(
    await one(
      app,
      "select * from studio.execution_runs where id=$1",
      original.id,
    ),
    original,
  );
  assert.ok(
    (
      await one(
        admin,
        "select array_agg(id) @> $2::bigint[] ok from studio.audit where office_id=$1",
        tenant,
        audit.ids,
      )
    ).ok,
  );
});

test("02E · người dùng từ chối, đổi hồ sơ và chạy lại bằng worker", async () => {
  const g = await armed(web);
  await tick();
  const old = await g.read();
  await g.act("reject");
  await g.act("retry");
  await assert.rejects(
    app.query("select studio.set_auto($1,$2,$3,true,$4,'fixture')", [
      g.tenant,
      g.id,
      old.version,
      web,
    ]),
    /stale/,
  );
  await app.query("select studio.set_auto($1,$2,$3,true,$4,'fixture')", [
    g.tenant,
    g.id,
    (await g.read()).version,
    { ...web, site: "Cửa hàng mới" },
  ]);
  await tick();
  const rows = (
    await app.query(
      "select status,payload->>'site' site from studio.execution_runs where goal=$1 order by task_version",
      [g.id],
    )
  ).rows;
  assert.deepEqual(rows, [
    { status: "rejected", site: web.site },
    { status: "review", site: "Cửa hàng mới" },
  ]);
  await g.act("cancel");
});

test("02E · hạn mức giờ 24, kích thước và trần gia hạn", async () => {
  const g = await armed(web);
  const w = randomUUID(),
    job = await work(w);
  const q = await one(
    admin,
    `select extract(epoch from lease-started)::float span
    from studio.auto_queue a join studio.execution_runs r on r.id=a.ticket where a.goal=$1`,
    g.id,
  );
  assert.ok(q.span > 0 && q.span <= 15);
  await admin.query(
    "update studio.execution_runs set started=now()-interval '53 seconds' where id=$1",
    [job.ticket],
  );
  assert.equal(await work(w, "renew", job.ticket), true);
  assert.equal(
    (
      await one(
        admin,
        `select lease=started+interval '60 seconds' limited
    from studio.auto_queue a join studio.execution_runs r on r.id=a.ticket where a.goal=$1`,
        g.id,
      )
    ).limited,
    true,
  );
  assert.equal(
    await work(w, "finish", job.ticket, (await perform(job)).result),
    "review",
  );
  await g.act("accept");
  await admin.query(
    `insert into studio.execution_runs(id,office_id,goal,step,kind,staff,actor,tool,provider,input_version,task_version,origin,status,payload,started,finished)
   select gen_random_uuid(),office_id,goal,step,kind,staff,actor,tool,provider,0,n+100,origin,'failed','{}',now()-interval '10 minutes',now()-interval '10 minutes'
   from studio.execution_runs cross join generate_series(1,22) n where id=$1`,
    [job.ticket],
  );
  const last = await work(w);
  assert.equal(last.kind, "spec");
  assert.equal(
    await work(w, "finish", last.ticket, (await perform(last)).result),
    "review",
  );
  await g.act("accept");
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
  assert.equal(
    (
      await one(
        app,
        "select count(*)::int n from studio.execution_runs where goal=$1",
        g.id,
      )
    ).n,
    24,
  );
  await assert.rejects(
    admin.query(
      "update studio.execution_runs set payload=jsonb_build_object('x',repeat('a',8193)) where id=$1",
      [last.ticket],
    ),
    { code: "23514" },
  );
  await assert.rejects(
    admin.query(
      "update studio.execution_runs set result=jsonb_build_object('x',repeat('a',12289)) where id=$1",
      [last.ticket],
    ),
    { code: "23514" },
  );
  await g.toggle(false);
  await release(w);
});

test("02E · 10 văn phòng, một người quản lý chung, khóa A vẫn bàn giao đúng tại B", async () => {
  const main = await armed(web);
  const session = (
    await one(app, "select current_setting('studio.token') as sid")
  ).sid;
  const offices = [main.tenant];
  for (let i = 1; i < 10; i++) {
    await login();
    const { office_id: o } = await one(app, "select * from studio.me()");
    await app.query(
      "select studio.manage_member($1,$2,'manager','active',array['tools.use'])",
      [o, main.user],
    );
    offices.push(o);
  }
  await app.query("select set_config('studio.token',$1,false)", [session]);
  assert.equal(
    (await app.query("select * from studio.my_offices()")).rowCount,
    10,
  );
  const jobs = [main];
  for (let i = 1; i < offices.length; i++) {
    await app.query("select studio.switch_office($1,$2)", [
      offices[i - 1],
      offices[i],
    ]);
    const g = await create(web, i % 2 ? "normal" : "high");
    await g.act("approve");
    await g.toggle();
    jobs.push(g);
    await assert.rejects(app.query("select * from studio.auto_queue"), {
      code: "42501",
    });
    assert.deepEqual(
      (await app.query("select goal,office_id from studio.auto_queue")).rows,
      [{ goal: g.id, office_id: g.tenant }],
    );
    await assert.rejects(
      app.query("select studio.set_auto($1,$2,1,false,null,null)", [
        main.tenant,
        main.id,
      ]),
    );
  }
  await app.query("select studio.switch_office($1,$2)", [
    offices.at(-1),
    offices[1],
  ]);
  await admin.query("update studio.offices set enabled=false where id=$1", [
    main.tenant,
  ]);
  const pair = [launch(["worker.mjs"]), launch(["worker.mjs"])];
  try {
    for (let i = 0; i < 100; i++) {
      if (
        (
          await one(
            admin,
            "select count(*)::int n from studio.execution_runs where actor=$1 and status='review'",
            main.user,
          )
        ).n === 9
      )
        break;
      await sleep(200);
    }
    assert.equal(
      (await app.query("select * from studio.execution_runs")).rowCount,
      1,
    );
    await jobs[1].act("accept");
    for (let i = 0; i < 40; i++) {
      if ((await jobs[1].read()).state === "review") break;
      await sleep(150);
    }
    const totals = await one(
      admin,
      `select count(*)::int n,count(distinct r.office_id)::int offices,
      count(*) filter(where r.office_id=$2)::int locked,
      count(distinct r.worker_id)::int workers,
      count(*) filter(where r.parent is not null and p.status='approved' and p.office_id=r.office_id and p.goal=r.goal)::int linked
      from studio.execution_runs r left join studio.execution_runs p on p.id=r.parent where r.actor=$1 and r.status in ('review','approved')`,
      main.user,
      main.tenant,
    );
    assert.deepEqual(totals, {
      n: 10,
      offices: 9,
      locked: 0,
      workers: 2,
      linked: 1,
    });
    assert.equal((await jobs[1].read()).state, "review");
  } finally {
    await Promise.all(
      pair.map(async (p) => {
        if (p.exitCode === null) {
          p.kill("SIGTERM");
          await once(p, "exit");
        }
      }),
    );
  }
});
