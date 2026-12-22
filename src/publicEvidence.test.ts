import { expect, test } from "vitest";
import { publicEvidence } from "./publicEvidence";
import { rankPublic, researchNote } from "./publicResearch";
import { shift } from "./shopeeHistory";
import { vietnamDay } from "./marketEvidence";
import type { Offer } from "./discovery";

const at = Date.now();
const end = shift(vietnamDay(at), -1);
const p = {
  code: "SH-1-2",
  name: "Tai nghe",
  category: "Công nghệ",
  origin: "Danh mục" as const,
  url: "https://shopee.vn/product/1/2",
  price: 150000,
  photo: "https://example.org/a.jpg",
};
const weeklySales = { previous: 20, current: 30, end };
const stored = {
  ...p,
  code: "SKU",
  price: 90000,
  url: "https://shopee.vn/item-i.1.2?x=2",
  weeklySales,
};
const feed = {
  market: "Shopee" as const,
  at,
  count: 1,
  items: [{ p: stored }],
};
const history = {
  latest: end,
  items: [{ p }],
  days: {
    [shift(end, -14)]: { [p.code]: 0 },
    [shift(end, -7)]: { [p.code]: 20 },
    [end]: { [p.code]: 55 },
  },
};
test("Giữ giá, mã và ảnh công khai, ưu tiên tăng trưởng trừ khi điểm thấp", () => {
  const match = publicEvidence([feed], undefined, at);
  const item = match({ p });
  expect(item.p).toEqual({ ...p, weeklySales });
  const rated = { p, rating: 5, reviews: 100 };
  const weak = { ...item, rating: 4, reviews: 200 };
  expect(rankPublic([rated, weak, item])).toEqual([item, rated, weak]);
  expect(researchNote(item, Date.parse(end) + 9 * 86400000).level).toBe(1);
  expect(
    match({ p: { ...p, url: "https://shopee.vn/product/2/2" } }).p.weeklySales,
  ).toBeUndefined();
});
test("Bỏ qua nguồn cũ, kỳ chưa hết, mẫu, khác nhà bán và chương trình hết hạn", () => {
  const row = { p: { ...p, seller: "ABC" } };
  for (const item of [
    { p: { ...stored, origin: "Mẫu" as const } },
    { p: { ...stored, seller: "XYZ" } },
    { p: stored, shopee: { ends: at, max: 10 } },
    ...[-7, 1].map((d) => ({
      p: { ...stored, weeklySales: { ...weeklySales, end: shift(end, d) } },
    })),
  ] satisfies Offer[]) {
    expect(
      publicEvidence([{ ...feed, items: [item] }], undefined, at)(row),
    ).toBe(row);
  }
});
test("Ba mốc Shopee, xung đột cùng kỳ và ưu tiên kỳ mới hơn", () => {
  const row = { p };
  expect(publicEvidence([], history, at)(row).p.weeklySales?.current).toBe(35);
  expect(
    publicEvidence([feed], history, at)(row).p.weeklySales,
  ).toBeUndefined();
  const old = {
    ...stored,
    weeklySales: { ...weeklySales, end: shift(end, -1) },
  };
  expect(
    publicEvidence([{ ...feed, items: [{ p: old }] }], history, at)(row).p
      .weeklySales?.current,
  ).toBe(35);
});
test("Ghi chú giá lịch sử không thay giá hay ảnh của trang đang đọc", () => {
  const prices = Object.fromEntries(
    Object.keys(history.days).map((d) => [d, { [p.code]: 120000 }]),
  );
  const item = publicEvidence([], { ...history, prices }, at)({ p });
  expect(item.change).toContain("120.000 → 120.000 → 120.000");
  expect(item.p.price).toBe(150000);
  expect(item.p.photo).toBe(p.photo);
});
