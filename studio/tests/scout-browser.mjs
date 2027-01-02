import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { signalFlow } from "./research-browser.mjs";
export async function scoutFlow(p, go, db) {
  assert.equal(process.env.STUDIO_TEST_DB, "isolated");
  const day = new Date().toISOString().slice(0, 10);
  await signalFlow(
    p,
    go,
    "Đồ dùng thử",
    "Giá đỡ gập;idea;Mẫu thử;VN lab;" + day + ";?",
  );
  await go(p, "/office");
  await p.locator(".goal textarea").fill("Tìm mặt hàng tiềm năng trong 7 ngày");
  await p.locator(".goal button").click();
  await p.waitForURL(/m=director.*intent=potential.*span=7/);
  await p
    .locator("#scout")
    .getByText(/Giá đỡ gập/)
    .first()
    .waitFor();
  await go(p, "/office?m=market");
  const panel = p.locator("#scout");
  await panel.getByText("Giá đỡ gập", { exact: false }).first().waitFor();
  await panel.getByText("Lưu sản phẩm").click();
  await panel.getByText(/Đã lưu/).waitFor();
  await panel.getByText(/Bật tự tìm/).click();
  await panel.getByText(/Tắt tự tìm/).waitFor();
  const url = new URL(process.env.DATABASE_URL);
  url.username = "studio_runner";
  url.password = randomUUID();
  await db.query(
    "create role studio_runner login nosuperuser nobypassrls password '" +
      url.password +
      "' in role studio_worker",
  );
  await db.query("select studio.activate_dispatch(studio.runtime_epoch())");
  const run = () =>
    execFileSync(process.execPath, ["worker.mjs", "--once"], {
      env: {
        PATH: process.env.PATH,
        LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH,
        WORKER_DATABASE_URL: url.href,
        STUDIO_LOCAL_SCOUT: "approved",
      },
    });
  run();
  run();
  assert.equal(
    (
      await db.query(
        "select count(*) n from studio.audit where event='Rà soát thị trường nội bộ'",
      )
    ).rows[0].n,
    "1",
  );
  await go(p, "/office");
  await panel.getByText(/Đã lưu/).waitFor();
  await panel.getByText("Xem chi tiết").click();
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await panel.getByText("Lựa chọn kinh doanh").click();
  await panel.getByText("Duyệt và chuyển Nguồn hàng").click();
  await p.waitForURL(/m=source/);
  const { rows } = await db.query(
    "select g.position,r.status,r.payload#>>'{research,series,0,term}' term from studio.market_picks p join studio.objectives g on g.id=p.goal join studio.execution_runs r on r.goal=g.id where p.state='selected'",
  );
  assert.deepEqual(rows, [
    { position: 1, status: "approved", term: "Giá đỡ gập" },
  ]);
  await go(p, "/office?m=market");
  await panel.getByText(/Tắt tự tìm/).click();
  await panel.getByText(/Bật tự tìm/).waitFor();
  console.log(
    "03C · Chromium 390px, mẫu, worker thật 2 lượt, 1 lần cập nhật, duyệt chuyển nguồn đạt",
  );
}
