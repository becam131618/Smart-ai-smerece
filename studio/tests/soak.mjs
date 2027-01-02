// Linux lab only, run via scripts/verify-soak.sh on a fresh cluster.
import { Client } from "pg";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
assert.equal(process.env.STUDIO_TEST_DB, "isolated");
const db = new Client({ connectionString: process.env.ADMIN_DATABASE_URL });
const app = new Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await app.connect();
const url = new URL(process.env.DATABASE_URL);
url.username = "studio_runner";
url.password = randomUUID();
const workers = [];
const query = async (sql, args) => (await db.query(sql, args)).rows[0];
try {
  if (
    (await query("select to_regprocedure('studio.runtime_epoch()') as id")).id
  )
    await db.query("select studio.activate_dispatch(studio.runtime_epoch())");
  await db.query(
    "create role studio_runner login nosuperuser nobypassrls password '" +
      url.password +
      "' in role studio_worker",
  );
  const tenants = [];
  for (let i = 0; i < 10; i++) {
    const {
      rows: [{ token }],
    } = await app.query("select studio.authenticate($1,$2,'Lab') token", [
      randomUUID() + "@example.org",
      randomUUID(),
    ]);
    tenants.push(token);
  }
  async function batch() {
    for (const [i, t] of tenants.entries()) {
      await app.query("select set_config('studio.token',$1,false)", [t]);
      const {
        rows: [{ office_id: o }],
      } = await app.query("select * from studio.me()");
      for (const priority of i === 0 ? ["normal", "high"] : ["normal"]) {
        const {
          rows: [{ id }],
        } = await app.query(
          "select studio.create_objective($1,$2,$3,'web',$4) id",
          [o, randomUUID(), "Thiết kế cửa hàng " + randomUUID(), { priority }],
        );
        await app.query(
          "select studio.advance_objective($1,$2,0,'approve',null)",
          [o, id],
        );
        await app.query("select studio.set_auto($1,$2,1,true,$3,'fixture')", [
          o,
          id,
          {
            site: "Cửa hàng " + i,
            source: "Mẫu thử",
            pages: ["Giới thiệu"],
            audience: "Khách hàng",
          },
        ]);
      }
    }
  }
  await batch();
  for (let i = 0; i < 2; i++)
    workers.push(
      spawn(process.execPath, ["worker.mjs"], {
        env: { PATH: process.env.PATH, WORKER_DATABASE_URL: url.href },
        stdio: "inherit",
      }),
    );
  const start = performance.now();
  let wave = 1;
  while (true) {
    const elapsed = (performance.now() - start) / 1000;
    if (wave < 3 && elapsed >= wave * 600) {
      await batch();
      wave++;
    }
    const stats = await Promise.all(
      workers.map(async (p) => {
        assert.equal(p.exitCode, null);
        const s = (await readFile("/proc/" + p.pid + "/stat", "utf8")).split(
          " ",
        );
        return {
          rssKiB: Number(
            (await readFile("/proc/" + p.pid + "/status", "utf8")).match(
              /VmRSS:\s+(\d+)/,
            )[1],
          ),
          ticks: +s[13] + +s[14],
        };
      }),
    );
    const counts =
      await query(`select (select count(*)::int from studio.worker_pulse where beat>now()-interval '15 seconds') alive,
   (select count(*)::int from pg_stat_activity where usename='studio_runner') connections,
   (select count(*)::int from studio.auto_queue where ticket is not null) leased,
   count(*)::int runs,count(distinct office_id)::int offices,count(distinct worker_id)::int workers,
   count(*) filter(where status='review')::int reviewed,count(*) filter(where status not in ('review','running'))::int errors
   from studio.execution_runs`);
    console.log(JSON.stringify({ elapsed, stats, ...counts }));
    if (elapsed >= 1800) {
      assert.equal(counts.reviewed, 33);
      assert.equal(counts.runs, 33);
      assert.equal(counts.offices, 10);
      assert.equal(counts.workers, 2);
      break;
    }
    await sleep(10000);
  }
  console.log(
    await query(`select avg(extract(epoch from r.started-q.due)) wait_s,max(extract(epoch from r.started-q.due)) max_wait_s,
 avg(extract(epoch from r.finished-r.started))*1000 mean_ms,max(extract(epoch from r.finished-r.started))*1000 max_ms,
 count(*) filter(where r.payload<>q.payload or r.office_id<>q.office_id) mismatches
 from studio.execution_runs r join studio.auto_queue q using(goal)`),
  );
} finally {
  for (const w of workers) w.kill("SIGTERM");
  await Promise.all(
    workers.map((w) =>
      w.exitCode === null
        ? new Promise((resolve) => w.once("exit", resolve))
        : null,
    ),
  );
  await app.end();
  await db.end();
}
