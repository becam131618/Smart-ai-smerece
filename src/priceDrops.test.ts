import { test, expect } from "vitest";
import { priceDrops } from "./priceDrops";
import type { Offer } from "./discovery";

const now = Date.parse("2026-05-03T17:01:00Z");
const day = 86400000;
function item(price = 95, history = [100, 100, 200], current?: number): Offer {
  return {
    p: {
      name: "Loa",
      code: "SP1",
      category: "Âm thanh",
      url: "https://shopee.vn/product/1/2",
      price,
      weeklySales:
        current == null
          ? undefined
          : { previous: 20, current, end: "2026-05-03" },
    },
    timeline: [...history, price].map((price, i) => ({
      price,
      at: now - (history.length - i) * day,
    })),
  };
}
test("Giá mới thấp nhất và giảm ít nhất 5% so với trung vị", () => {
  expect(
    priceDrops(
      [
        item(),
        item(96),
        item(95, [95, 110, 110]),
        item(95, [96, 99, 101, 105]),
      ],
      now,
    ),
  ).toMatchObject([
    { index: 0, median: 100, count: 3, growing: false },
    { index: 3, median: 100, count: 4 },
  ]);
});
test("Cần ba ngày riêng trong tuần trước và mốc hôm nay", () => {
  const row = item();
  row.timeline![0].at = now - 8 * day;
  expect(priceDrops([row], now)).toHaveLength(0);
  row.timeline![0].at = now - day;
  expect(priceDrops([row], now)).toHaveLength(0);
  expect(priceDrops([item()], now + day)).toHaveLength(0);
  expect(priceDrops([item()], now - 1)).toHaveLength(0);
});
test("Loại tín hiệu xấu, giá lệch và ưu đãi hết hạn", () => {
  const r = item();
  expect(
    priceDrops(
      [
        { ...r, rating: 4.4 },
        { ...r, shopee: { max: 100, ends: now } },
        item(80, undefined, 10),
        { ...r, p: { ...r.p, price: 90 } },
      ],
      now,
    ),
  ).toEqual([]);
});
test("Chọn tối đa ba, ưu tiên tăng trưởng trước mức giảm", () => {
  expect(
    priceDrops(
      [item(80), item(90), item(95, undefined, 30), item(70)],
      now,
    ).map((r) => r.index),
  ).toEqual([2, 3, 0]);
});
