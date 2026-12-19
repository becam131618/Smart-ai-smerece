import { test, expect } from "vitest";
import { checkShopee, summarizeCheck } from "./shopeeDiagnostic";
import { seed } from "./seed";
const p = seed().products[0];
test("Phân biệt hoa hồng dương, thiếu mốc và mốc quá cũ", () => {
  const now = Date.now();
  const text = summarizeCheck(
    [
      { p },
      {
        p: {
          ...p,
          feedCommission: 4,
          sourceUpdatedAt: new Date(now - 90000000).toISOString(),
        },
      },
    ],
    now,
    now,
  );
  expect(text).toContain("1 có hoa hồng dương");
  expect(text).toContain("1 chưa rõ");
  expect(text).toContain("1 sai mốc");
});
test("Danh mục chỉ có ưu đãi hết hạn không báo sẵn sàng", async () => {
  const result = await checkShopee(
    {
      market: "Shopee",
      at: Date.now(),
      count: 1,
      items: [{ p, shopee: { max: p.price, ends: 1 } }],
    },
    new AbortController().signal,
  );
  expect(result.ok).toBe(false);
  expect(result.text).toContain("hết hạn");
});
