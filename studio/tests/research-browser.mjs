import assert from "node:assert/strict";
export async function signalFlow(p, go, category, lines) {
  assert.equal(process.env.STUDIO_TEST_DB, "isolated");
  await go(p, "/office?m=director");
  const title = "Khảo sát thị trường Affiliate " + category;
  await p.locator("#objectives [name=objective]").fill(title);
  await p.locator("#objectives [value=planGoal]").click();
  const goal = p.locator("#objectives article").filter({ hasText: title });
  await goal.locator("button[value=approve]").click();
  await goal.locator("button[value=approve]").waitFor({ state: "detached" });
  await go(p, "/office?m=market");
  const panel = p.locator("#research");
  await panel.locator("[name=group]").fill(category);
  await panel.locator("[name=signals]").fill(lines);
  await panel.locator("form button").click();
  await p.waitForURL(/study=/);
  assert.match(p.url(), /study=review/);
  await panel
    .locator("article")
    .first()
    .getByText(/Chờ duyệt/)
    .waitFor();
  await go(p, "/office?m=director");
  await goal.locator("button[value=accept]").click();
  await goal.locator("button[value=accept]").waitFor({ state: "detached" });
  await go(p, "/office?m=source");
  const card = panel.locator("article").filter({ hasText: title });
  await card.getByText(/Đã duyệt bàn giao/).waitFor();
  assert.equal(await card.locator("details").count(), lines.split("\n").length);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log(
    "03B · Chromium ·",
    category,
    await card.locator("p").first().textContent(),
  );
}
