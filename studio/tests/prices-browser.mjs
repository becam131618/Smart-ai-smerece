// Run only against the isolated Studio lab. The live probe is outside CI.
import assert from "node:assert/strict";
export async function priceFlow(p, go, live = false) {
  assert.equal(process.env.STUDIO_TEST_DB, "isolated");
  await go(p, "/office?m=director");
  await p
    .locator("#objectives [name=objective]")
    .fill("Khảo sát giá cà phê Affiliate");
  await p.locator("#objectives [value=planGoal]").click();
  const goal = p
    .locator("#objectives article")
    .filter({ hasText: "Khảo sát giá cà phê" });
  await goal.locator("button[value=approve]").click();
  await goal.locator("button[value=approve]").waitFor({ state: "detached" });
  await go(p, "/office?m=market");
  const panel = p.locator("#observations");
  if (live) {
    await panel.locator("[name=keyword]").fill("coffee");
    await panel.locator("button[value=open-prices]").click();
  } else {
    await panel.getByText("Nhập báo giá thủ công").click();
    for (const [k, v] of Object.entries({
      url: "https://example.org/item",
      product: "A01",
      name: "Cà phê thử",
      price: "99000",
      supplier: "Cửa hàng thử",
      pack: "250 g",
      observed: "2025-01-01",
      proof: "Báo giá mẫu",
    }))
      await panel.locator('[name="' + k + '"]').fill(v);
    await panel.locator("button[value=user]").click();
  }
  await p.waitForURL(/collection=/);
  assert.match(p.url(), /collection=ok/);
  await panel.locator("button[value=submit]").first().click();
  await p.waitForURL(/collection=review/);
  await go(p, "/office?m=director");
  await goal.locator("button[value=accept]").click();
  await goal.locator("button[value=accept]").waitFor({ state: "detached" });
  for (const m of ["source", "analysis"]) {
    await go(p, "/office?m=" + m);
    await panel.locator("summary").first().click();
    await panel
      .getByText(/Đã duyệt bàn giao/)
      .first()
      .waitFor();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  console.log(
    "03A · Chromium, duyệt, bàn giao, nguồn và sản phẩm",
    live ? "Open Prices" : "báo giá mẫu",
  );
}
