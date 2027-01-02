import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { perform, tool } from "./lib/execution.ts";
import { readHandoff } from "./lib/capabilities.ts";

// Separate credentials. No browser cookies, service-role fallback or ambient PG defaults.
export async function runWorker({
  once = false,
  checkpoint = async () => {},
} = {}) {
  const url = process.env.WORKER_DATABASE_URL;
  if (
    !url ||
    new URL(url).username !== "studio_runner" ||
    !new URL(url).password
  )
    throw Error("Cần WORKER_DATABASE_URL riêng cho studio_runner");
  const pool = new Pool({
    connectionString: url,
    max: 1,
    connectionTimeoutMillis: 3000,
    statement_timeout: 4000,
    query_timeout: 5000,
  });
  pool.on("error", () => console.warn("Mất kết nối worker"));
  const id = randomUUID();
  let stop = false;
  const halt = () => {
    stop = true;
  };
  process.once("SIGINT", halt);
  process.once("SIGTERM", halt);
  const call = async (op, ticket = null, data = null) =>
    (
      await pool.query("select studio.work($1,$2,$3,$4) packet", [
        id,
        op,
        ticket,
        data,
      ])
    ).rows[0].packet;
  let nextScan = 0;
  async function tick() {
    const {
      rows: [identity],
    } = await pool.query(
      "select current_user='studio_runner' and not rolsuper and not rolbypassrls and not has_table_privilege('studio.execution_runs','select') safe from pg_roles where rolname=current_user",
    );
    if (!identity?.safe) throw Error("credential");
    const job = await call("claim");
    if (!job) {
      if (process.env.STUDIO_LOCAL_SCOUT === "approved" && Date.now() >= nextScan) {
        nextScan = Date.now() + 60000;
        await pool.query("select studio.refresh_market($1)", [id]);
      }
      return;
    }
    const { ticket } = job;
    await checkpoint("claimed");
    if (!(await call("renew", ticket))) return;
    let lost = false;
    const pulse = setInterval(async () => {
      try {
        if (!(await call("renew", ticket))) lost = true;
      } catch {
        lost = true;
      }
    }, 4000);
    try {
      let result;
      try {
        const entry = tool(job.kind);
        if (
          !entry?.available ||
          entry.type === "C" ||
          entry.effect !== "draft" ||
          entry.staff !== job.staff
        )
          throw Error("invalid");
        if (job.step.depends)
          readHandoff(job.step.input, job.goal, job.office, job.step.depends);
        await checkpoint("executing");
        if (lost || !(await call("renew", ticket))) return;
        const out = await perform(job, false);
        result = entry.output.parse(out.result);
      } catch (e) {
        const error =
          e.name === "TimeoutError"
            ? "timeout"
            : e.message === "missing"
              ? "missing"
              : "invalid";
        if (!lost) await call("fail", ticket, { error });
        return;
      }
      await checkpoint("computed");
      if (!lost) await call("finish", ticket, result);
      await checkpoint("committed");
    } finally {
      clearInterval(pulse);
    }
  }
  try {
    do {
      try {
        await tick();
      } catch (e) {
        if (once || e.message === "credential") throw Error("Worker bị chặn");
        console.warn("Worker không thể xử lý, sẽ kiểm tra lại");
        await sleep(3000);
      }
      if (!once && !stop) await sleep(2000);
    } while (!stop && !once);
  } finally {
    process.removeListener("SIGINT", halt);
    process.removeListener("SIGTERM", halt);
    await call("stop").catch(() => {});
    await pool.end();
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runWorker({ once: process.argv.includes("--once") });
