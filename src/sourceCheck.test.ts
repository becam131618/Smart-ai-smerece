import { test, expect } from "vitest";
import {
  summarizeSource,
  startTracking,
  checkSaved,
  type Check,
} from "./sourceCheck";
import { parseFeed } from "./marketFeeds";
const at = Date.parse("2026-08-01T16:59:59Z");
const items = parseFeed(
  "Shopee",
  "Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate,Affiliate Link\n12,34,Đèn,120000,https://down-vn.img.susercontent.com/file/test,https://shopee.vn/product/12/34,10%,https://s.shopee.vn/test",
  at,
);
const file: Check = {
  feed: { market: "Shopee", at, count: 1, items },
  items,
  at,
};
const live: Check = {
  ...file,
  feed: { market: "Shopee", at, count: 1, url: "https://example.org/shop.csv" },
};
test("Đếm theo định danh sản phẩm, tách liên kết nguồn khỏi liên kết đã duyệt", () => {
  const report = summarizeSource(
    file,
    [{ ...items[0].p, url: "https://shopee.vn/den-i.12.34" }],
    at,
  );
  expect(report.outside).toEqual([]);
  expect(report.rates).toBe(1);
  expect(report.links).toBe(1);
  expect(report.active[0].p.affiliate).toBeUndefined();
});
test("Kiểm tra lại tệp cũ không làm mới ngày nhập", async () => {
  const old = await checkSaved(file.feed, new AbortController().signal);
  expect(old.feed.at).toBe(at);
  expect(() =>
    startTracking({ ...old, at: at + 1000 }, undefined, at + 1000),
  ).toThrow("tệp mới");
  expect(() => startTracking(live, undefined, at + 1000)).toThrow("URL");
});
test("Gắn đúng một URL, giữ mốc cùng nguồn và bỏ mốc khi đổi nguồn", () => {
  const first = startTracking(live, undefined, at);
  expect(first.config).toEqual({ mode: "feeds", query: "Shopee", url: "" });
  expect(startTracking({ ...live, at: at + 1 }, first, at + 1).previous).toBe(
    at,
  );
  expect(startTracking(file, first, at).previous).toBeUndefined();
  expect(
    startTracking(
      {
        ...live,
        feed: {
          market: "Shopee",
          at,
          count: 1,
          url: "https://example.org/b.csv",
        },
      },
      first,
      at,
    ).previous,
  ).toBeUndefined();
});
test("Chặn ưu đãi hết hạn giữa lúc xem và lúc bật theo dõi", () => {
  const offer = { ...items[0], shopee: { max: 120000, ends: at + 1 } };
  const source = { ...live, items: [offer] };
  expect(summarizeSource(source, [], at + 1).active).toHaveLength(0);
  expect(() => startTracking(source, undefined, at + 1)).toThrow();
});
