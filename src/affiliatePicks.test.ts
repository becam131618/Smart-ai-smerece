import { test, expect } from "vitest";
import type { Offer } from "./discovery";
import { affiliatePicks } from "./affiliatePicks";
const now = Date.parse("2026-05-10T10:00:00+07:00");
function offer(current = 25, price = 100000, rate = 10): Offer {
  return {
    rating: 4.5,
    p: {
      name: "Loa",
      price,
      category: "Âm thanh",
      code: "A",
      url: "https://shopee.vn/product/1/2",
      feedCommission: rate,
      weeklySales: { previous: 20, current, end: "2026-05-09" },
    },
  };
}
test("Ưu tiên tăng tuyệt đối rồi hoa hồng theo giá và điểm, tối đa ba", () => {
  const rows = [
    offer(),
    offer(25, 300000, 5),
    offer(26),
    { ...offer(), rating: 4.8 },
  ];
  expect(affiliatePicks(rows, now).map((x) => [x.index, x.amount])).toEqual([
    [2, 10000],
    [1, 15000],
    [3, 10000],
  ]);
});
test("Thiếu điểm hoặc tỷ lệ chỉ để kiểm tra, không suy từ bộ đếm", () => {
  const row = offer(100);
  row.p.feedCommission = undefined;
  expect(
    affiliatePicks([row, offer(), { ...offer(), rating: undefined }], now).map(
      (x) => [x.index, x.ready],
    ),
  ).toEqual([
    [1, true],
    [0, false],
    [2, false],
  ]);
  row.p.weeklySales = undefined;
  expect(affiliatePicks([{ ...row, sold: 100000 }], now)).toEqual([]);
});
test("Loại điểm thấp, tỷ lệ 0, kỳ cũ, chưa đạt ngưỡng và ưu đãi hết hạn", () => {
  expect(
    affiliatePicks(
      [
        { ...offer(), rating: 4.49 },
        offer(25, 10000, 0),
        offer(24),
        { ...offer(), shopee: { max: 100000, ends: now } },
        { ...offer(), publicTerms: { inStock: true, validUntil: now - 1 } },
      ],
      now,
    ),
  ).toEqual([]);
  expect(affiliatePicks([offer()], now + 7 * 86400000)).toEqual([]);
});
