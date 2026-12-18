import { test, expect, vi, afterEach } from "vitest";
import { connectFeed, parseFeed, scanFeeds, type Feed } from "./marketFeeds";
const photo = "https://example.org/photo.jpg";
const csv = (url: string) =>
  "Seller SKU,Product Name,Sale Price,Product URL,Main Image,Commission Rate\nA,Đèn,120000," +
  url +
  "," +
  photo +
  ",10%";
const lazada = "https://www.lazada.vn/products/den-i123-s456.html";
const at = Date.now();
afterEach(() => vi.unstubAllGlobals());
test("Nhận danh mục theo đúng tên miền, giữ ảnh và tỷ lệ, không tự gắn Affiliate", () => {
  for (const [market, url] of [
    ["Lazada", lazada],
    ["Droppii", "https://droppii.vn/products/den"],
    ["TikTok Shop", "https://shop.tiktok.com/view/product/12345678"],
    ["Shopee", "https://shopee.vn/product/12/34"],
  ] as const) {
    const [item] = parseFeed(market, csv(url), at);
    expect(item.p).toMatchObject({
      url,
      photo,
      feedCommission: 10,
      price: 120000,
    });
    expect(item.p.affiliate).toBeUndefined();
  }
});
test("Từ chối nhầm nguồn, link rút gọn, thiếu ảnh, trùng, link tiếp thị thay link gốc", () => {
  for (const input of [
    csv("https://lazada.vn.example.org/products/den-i123.html"),
    csv("https://lzd.co/short"),
    csv(lazada).replace(photo, ""),
    csv(lazada).replace("Product URL", "Affiliate Link"),
    csv(lazada) + "\n" + csv(lazada).split("\n")[1].replace("A,", "B,"),
  ])
    expect(() => parseFeed("Lazada", input, at)).toThrow();
});
test("Giữ bước duyệt riêng Shopee và bỏ ưu đãi đã hết hạn", async () => {
  const text =
    "Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Commission Rate,Affiliate Link\n12,34,Đèn,120000," +
    "https://down-vn.img.susercontent.com/file/test" +
    ",https://shopee.vn/product/12/34,10%,https://s.shopee.vn/test";
  const items = parseFeed("Shopee", text, at);
  expect(items[0].shopee?.offerLink).toBe("https://s.shopee.vn/test");
  items[0].shopee!.ends = at - 1;
  const [result] = await scanFeeds(
    [{ market: "Shopee", at, count: 1, items }],
    "",
    new AbortController().signal,
  );
  expect(result.items).toEqual([]);
});
test("Lỗi URL được cô lập, lọc đúng sàn trước khi tải", async () => {
  const signal = new AbortController().signal;
  const cached = await connectFeed(
    "Lazada",
    new File([csv(lazada)], "abc.csv"),
    signal,
  );
  const feeds: Feed[] = [
    cached,
    { market: "Droppii", url: "https://example.org/partner", at, count: 1 },
  ];
  const request = vi.fn().mockResolvedValue(new Response("", { status: 403 }));
  vi.stubGlobal("fetch", request);
  expect(await scanFeeds(feeds, "lazada", signal)).toHaveLength(1);
  expect(request).not.toHaveBeenCalled();
  const both = await scanFeeds(feeds, "", signal);
  expect(both[0].items).toHaveLength(1);
  expect(both[1].items).toBeNull();
  expect(request.mock.calls[0][1].credentials).toBe("omit");
});
