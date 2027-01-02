import { cases } from "./goals.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { Client } from "pg";
if (
  process.env.STUDIO_TEST_DB !== "isolated" ||
  process.env.EVALUATE_LOCAL !== "yes"
)
  throw Error("Lab only");
const origin = "http://127.0.0.1:3213";
const db = new Client({ connectionString: process.env.ADMIN_DATABASE_URL });
await db.connect();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(origin + "/storefront?auth=register");
  await page.fill("[name=name]", "Lab 02B");
  await page.fill("[name=email]", process.env.LAB_EMAIL);
  await page.fill("[name=password]", process.env.LAB_PASSWORD);
  await page.locator("form button").click();
  await page.waitForURL(origin + "/office");
  await page.goto(origin + "/office?m=director");
  await page.fill("#objectives [name=objective]", cases[2]);
  await page.click("#objectives [value=planGoal]");
  const card = page.locator("#objectives article");
  await card.locator("[value=begin]").click();
  await card.locator("[value=apply]").waitFor({ timeout: 50000 });
  const query = async () =>
    (
      await db.query(
        "select g.id,g.version,g.state,g.approved_by,jsonb_array_length(g.steps) n,r.model,r.provider,r.usage,r.status from studio.objectives g join studio.planning_runs r on r.goal=g.id where g.request=$1",
        [cases[2]],
      )
    ).rows[0];
  const initial = await query();
  assert.equal(initial.status, "proposed");
  assert.equal(initial.provider, "ollama");
  assert.equal(initial.model, process.env.OLLAMA_MODEL);
  assert.ok(initial.usage.tokensOut > 0);
  assert.equal(initial.n, 8);
  await card.locator("[value=apply]").click();
  await card.getByText("Kế hoạch AI đã chọn").waitFor();
  const draft = await query();
  assert.equal(draft.state, "plan");
  assert.equal(draft.n, 1);
  assert.equal(draft.approved_by, null);
  await page.reload();
  await card.locator("[value=approve]").click();
  await card.locator("[value=start]").waitFor();
  const final = await query();
  assert.equal(final.state, "ready");
  assert.ok(final.approved_by);
  assert.equal(initial.id, final.id);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "Chromium -> Ollama -> PostgreSQL -> duyệt riêng",
    final.model,
    final.n,
    final.usage,
  );

  const first = "Marketing cho quán trà";
  const clarified = "Chỉ cần Marketing cho sản phẩm đã có của quán trà";
  await page.fill("#objectives [name=objective]", first);
  await page.click("#objectives [value=planGoal]");
  const next = page.locator("#objectives article").filter({ hasText: first });
  const id = await next.getAttribute("id");
  await next.locator("summary").filter({ hasText: "Làm rõ" }).click();
  await next.locator("textarea[name=request]").fill(clarified);
  await next.locator("[value=clarify]").click();
  const same = page.locator("#" + id);
  await same.locator("h3").filter({ hasText: clarified }).waitFor();
  await same.locator("[value=analyze]").click();
  await same.getByText(/Lượt 1\/3/).waitFor({ timeout: 50000 });
  const {
    rows: [row],
  } = await db.query(
    "select g.id,g.version,g.state,g.approved_by,r.status,r.error_code,r.usage from studio.objectives g join studio.planning_runs r on g.id=r.goal where request=$1",
    [clarified],
  );
  assert.equal(id, "goal-" + row.id);
  assert.equal(row.version, 1);
  assert.equal(row.state, "plan");
  assert.equal(row.approved_by, null);
  assert.ok(row.usage.tokensOut > 0);
  if (row.status === "failed") {
    assert.ok(["invalid", "incomplete"].includes(row.error_code));
    assert.equal(await same.locator("[value=apply]").count(), 0);
  } else assert.equal(row.status, "proposed");
  console.log(
    "022 · làm rõ, suy luận không gợi ý, chưa duyệt",
    row.status,
    row.error_code,
    row.usage,
  );
} finally {
  await browser.close();
  await db.end();
}
