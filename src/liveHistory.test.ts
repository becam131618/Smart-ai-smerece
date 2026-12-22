import { expect, test } from "vitest";
import { capturePrices, type Reading } from "./liveHistory";

const now = Date.parse("2026-04-30T23:59:00+07:00");
const day = 86400000;
function row(
  source: Reading["source"] = "public",
  price = 150000,
  sold?: number,
): Reading {
  return {
    source,
    offer: {
      sold,
      p: {
        code: "SH-12-34",
        name: "Đèn",
        category: "Nhà",
        url: "https://shopee.vn/product/12/34",
        price,
      },
    },
  };
}
test("Giữ lần đọc cuối ngày Việt Nam, không suy diễn doanh số thiếu", () => {
  const first = capturePrices({}, [row("public", 150000, 10)], now - 1000);
  const last = capturePrices(first.history, [row("public", 140000)], now);
  const next = row("public", 135000, 0);
  const result = capturePrices(last.history, [next], now + 60000);
  expect(result.recorded.get(next.offer)).toEqual([
    { at: now, price: 140000, sold: undefined },
    { at: now + 60000, price: 135000, sold: 0 },
  ]);
  expect(capturePrices(result.history, [row()], now).recorded.size).toBe(0);
  expect(
    capturePrices(result.history, [row()], now + 22 * day)
      .recorded.values()
      .next().value,
  ).toHaveLength(1);
});
test("Tách nguồn, cửa hàng và lần kết nối danh mục", () => {
  const other = row();
  other.offer.p.url = "https://shopee.vn/product/90/34";
  const { history } = capturePrices(
    {},
    [row("api"), row(), other, row(1), row(2)],
    now,
  );
  expect(Object.keys(history)).toHaveLength(5);
  expect(JSON.stringify(history)).not.toContain("https://");
});
test("Không ghi thêm ngày cho danh mục có cùng giờ cập nhật, bỏ mốc quá cũ hoặc tương lai", () => {
  const entry = row(1);
  entry.offer.p.sourceUpdatedAt = new Date(now).toISOString();
  const first = capturePrices({}, [entry], now);
  const second = capturePrices(first.history, [entry], now + 60000);
  expect(second.history).toEqual(first.history);
  expect(capturePrices({}, [entry], now - 1).recorded.size).toBe(0);
  expect(capturePrices({}, [entry], now + day + 1).recorded.size).toBe(0);
});
