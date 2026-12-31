import { randomUUID } from "node:crypto";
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
  await page.fill("[name=name]", "Lab 02C.2");
  await page.fill("[name=email]", randomUUID() + "@example.org");
  await page.fill("[name=password]", process.env.LAB_PASSWORD);
  await page.locator("form button").click();
  await page.waitForURL(origin + "/office");
  await page.goto(origin + "/office?m=director");
  const request = "Bút Affiliate " + randomUUID();
  await page.fill("#objectives [name=objective]", request);
  await page.click("#objectives [value=planGoal]");
  const card = page.locator("#objectives article");
  await card.locator("[value=approve]").click();
  const info = async () =>
    (
      await db.query(
        "select r.*,floor(extract(epoch from (finished-started))*1000) ms from studio.execution_runs r join studio.objectives g on r.goal=g.id where g.request=$1 order by task_version",
        [request],
      )
    ).rows;
  for (let i = 0; i < 5; i++) {
    const detail = card
      .locator("details")
      .filter({ has: page.locator("[name=execute]") });
    await detail.waitFor();
    if (!(await detail.evaluate((x) => x.open)))
      await detail.locator("summary").click();
    if (!i) {
      await detail.locator("[name=origin]").selectOption("fixture");
      await detail.locator("[name=payload]").fill(
        JSON.stringify({
          source: "Phòng thử",
          asOf: "2026-01-05",
          mode: "Affiliate",
          audience: "Sinh viên",
          products: [
            {
              name: "Bút",
              supplier: "Xưởng thử",
              price: 100000,
              rate: 10,
              terms: "Sau đối soát",
              other: 2000,
            },
          ],
          orders: 10,
          ads: 16000,
        }),
      );
    }
    await detail.locator(i === 4 ? "[value=generate]" : "[value=run]").click();
    await card
      .locator("[value=accept], [value=retry]")
      .waitFor({ timeout: 50000 });
    const rows = await info(),
      r = rows[i];
    assert.equal(rows.length, i + 1);
    assert.equal(r.origin, "fixture");
    assert.equal(r.parent, rows[i - 1]?.id ?? null);
    if (i === 4) {
      assert.equal(r.model, "qwen2.5:1.5b");
      assert.ok(r.tokens_out > 0);
      assert.ok(r.status === "review" || r.error_code === "quality");
      console.log(
        "Qwen · nội dung",
        r.status,
        r.tokens_in,
        r.tokens_out,
        r.ms,
        JSON.stringify(r.result.text.split("\n")[0]),
      );
      break;
    }
    assert.equal(r.status, "review");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await card.locator("[value=accept]").click();
  }
} finally {
  await browser.close();
  await db.end();
}
