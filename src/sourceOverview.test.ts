import { expect, test, vi } from "vitest";
import { checkSources, sourceOverview } from "./sourceOverview";
import { parseFeed, type Feed } from "./marketFeeds";

const now = Date.parse("2026-05-20T04:00:00Z");
const items = parseFeed(
  "Lazada",
  "SKU,Product Name,Product URL,Sale Price,Main Image,Commission Rate,Sold Previous 7d,Sold 7d,Period End\nA,Đèn,https://lazada.vn/products/den-i123.html,120000,https://example.org/den.jpg,10%,20,40,2026-05-19",
  now,
);
const feed: Feed = { market: "Lazada", items, at: now, count: 1 };
const check = { feed, items, at: now };
test("Phân biệt đã lưu, đọc được và dữ liệu cũ", () => {
  expect(sourceOverview(undefined, undefined, [], now).label).toBe(
    "Chưa có danh mục",
  );
  expect(sourceOverview(feed, undefined, [], now).label).toBe("Tệp đã lưu");
  expect(sourceOverview(feed, check, [], now)).toMatchObject({
    active: 1,
    outside: 1,
    rates: 1,
    weekly: 1,
  });
  expect(sourceOverview(feed, check, [], now + 8 * 86400000)).toMatchObject({
    label: "Tệp cũ",
    weekly: 0,
  });
});
test("Chỉ đếm hoa hồng dương và kỳ bán của hàng ngoài kho còn hiệu lực", () => {
  expect(sourceOverview(feed, check, [items[0].p], now)).toMatchObject({
    active: 1,
    outside: 0,
    rates: 0,
    weekly: 0,
  });
  const expired = { ...items[0], shopee: { max: 1000, ends: now } };
  expect(
    sourceOverview(feed, { ...check, items: [expired] }, [], now).active,
  ).toBe(0);
  const zero = { ...items[0], p: { ...items[0].p, feedCommission: 0 } };
  expect(sourceOverview(feed, { ...check, items: [zero] }, [], now).rates).toBe(
    0,
  );
});
test("URL lỗi không làm mất kết quả tệp hay thay đổi ngày nhập", async () => {
  const call = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response("", { status: 403 }));
  try {
    const results = await checkSources(
      [
        feed,
        {
          market: "Shopee",
          at: now,
          count: 1,
          url: "https://example.org/feed.csv",
        },
      ],
      new AbortController().signal,
    );
    expect(call).toHaveBeenCalledTimes(1);
    expect(results.Lazada).toMatchObject({ feed, items });
    expect(results.Shopee).toEqual({ error: "Nguồn trả lỗi HTTP 403" });
  } finally {
    call.mockRestore();
  }
});
