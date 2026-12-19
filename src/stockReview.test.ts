import { expect, test } from "vitest";
import { applyReview, stockReviews, stockSignals } from "./stockReview";
import { seed } from "./seed";
import { compose } from "./content";
import { snapshotWatch } from "./watch";
import { schema, type Product } from "./model";
import type { Offer } from "./discovery";
const now = Date.parse("2026-07-16T01:00:00Z");
const old: Product = {
  code: "MY1",
  name: "Tai nghe · xanh",
  category: "Thiết bị",
  url: "https://shopee.vn/product/12/34",
  price: 180000,
  feedCommission: 10,
  photo: "https://example.org/blue",
  affiliate: { url: "https://s.shopee.vn/old", network: "Shopee", rate: 10 },
  shopeeInfo: {
    checked: now - 1000,
    source: "Tệp Shopee",
    ends: now - 100,
    sold: 100,
  },
};
const offer: Offer = {
  p: {
    ...old,
    code: "SH-12-34",
    name: "Tai nghe",
    url: "https://shopee.vn/tai-nghe-i.12.34",
    price: 220000,
    feedCommission: 12,
    weeklySales: { end: "2026-07-15", previous: 12, current: 25 },
  },
  sold: 140,
  shopee: {
    max: 260000,
    ends: now + 1000,
    offerLink: "https://s.shopee.vn/new",
  },
};
const watch = snapshotWatch(
  { mode: "file", query: "dưới 200k", url: "" },
  [offer],
  [],
  now,
);
const data = {
  ...seed(),
  products: [old],
  drafts: [{ ...compose(old, "Bài Facebook", "", ""), approved: true }],
};
test("Cùng shop và mã, giữ phân loại và ảnh, gỡ ưu đãi cũ, bỏ duyệt nội dung", () => {
  const result = applyReview(data, watch, old.code, 230000, false, now);
  const p = result.products[0];
  expect(p).toMatchObject({
    code: old.code,
    name: old.name,
    photo: old.photo,
    price: 230000,
    feedCommission: 12,
    weeklySales: offer.p.weeklySales,
    shopeeInfo: { sold: 140, ends: now + 1000 },
  });
  expect(p.affiliate).toBeUndefined();
  expect(result.drafts[0].approved).toBe(false);
  expect(stockReviews([p], watch, now)).toEqual([]);
  expect(old.price).toBe(180000);
  expect(schema.safeParse({ ...data, ...result }).success).toBe(true);
});
test("Chỉ gắn liên kết mới đã chọn và không dùng chung mã khác", () => {
  expect(
    applyReview(data, watch, old.code, 230000, true, now).products[0].affiliate
      ?.url,
  ).toBe(offer.shopee?.offerLink);
  const other = { ...old, code: "MY2", url: offer.shopee!.offerLink! };
  expect(() =>
    applyReview(
      { ...data, products: [old, other] },
      watch,
      old.code,
      230000,
      true,
      now,
    ),
  ).toThrow();
});
test("Từ chối giá ngoài khoảng và ưu đãi vừa hết hạn", () => {
  for (const price of [219999, 260001, NaN, 230000.5])
    expect(() =>
      applyReview(data, watch, old.code, price, false, now),
    ).toThrow();
  expect(() =>
    applyReview(data, watch, old.code, 230000, false, now + 1000),
  ).toThrow();
});
test("Không ghép trùng, khác shop, dữ liệu mẫu hay lần quét cũ", () => {
  for (const stock of [
    [old, { ...old, code: "DUP" }],
    [{ ...old, url: "https://shopee.vn/product/13/34" }],
    [{ ...old, origin: "Mẫu" as const }],
    [{ ...old, shopeeInfo: { ...old.shopeeInfo!, checked: now + 1 } }],
  ])
    expect(stockReviews(stock, watch, now)).toEqual([]);
  expect(stockReviews([old], { ...watch, at: now - 86400000 }, now)).toEqual(
    [],
  );
});
test("Nguồn thiếu hạn không làm sống lại ưu đãi cũ", () => {
  const partial = { ...watch, offers: [{ ...offer, shopee: { max: 260000 } }] };
  expect(
    applyReview(data, partial, old.code, 230000, false, now).products[0]
      .shopeeInfo?.ends,
  ).toBe(now - 100);
});
test("Tín hiệu ba ngày khớp sản phẩm trong kho và không dùng mốc thiếu", () => {
  const points = [100, 110, 135].map((sold, i) => ({
    sold,
    at: now - (2 - i) * 86400000,
  }));
  const tracks = new Map([[offer.p.url, points]]);
  expect(stockSignals([old], { ...watch, tracks }, now)[0].pace).toEqual({
    before: 10,
    now: 25,
  });
  points.shift();
  expect(stockSignals([old], { ...watch, tracks }, now)).toEqual([]);
});
