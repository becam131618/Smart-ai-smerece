import { test, expect } from "vitest";
import { parseLazada, lazadaLink } from "./lazadaPage";
import { searchAddress, pricePicks } from "./publicMarket";
const base = "https://www.lazada.vn/";
const node = {
  productLink: base + "products/tai-nghe-i123-s456.html?tracking=1",
  productName: "Tai nghe",
  priceMin: 120000,
  imageUrl: "https://vn-live.slatic.net/p/x.jpg",
};
test("Chỉ mở tìm kiếm trên đúng sàn", () => {
  expect(searchAddress("Shopee", " a&b ")).toBe(
    "https://shopee.vn/search?keyword=a%26b",
  );
  expect(searchAddress("Lazada", "abc")).toBe(base + "catalog/?q=abc");
  expect(
    lazadaLink(node.productLink.replace(".vn/", ".vn.example.com/"), base),
  ).toBeUndefined();
});
test("Bỏ trùng, ảnh ngoài sàn, sai giá và tham số theo dõi", () => {
  const { rows, invalid } = parseLazada([
    { ...node, imageUrl: "https://slatic.net.example.org/x" },
    { ...node, priceMin: 0 },
    node,
    node,
  ]);
  expect(invalid).toBe(3);
  expect(rows[0].p).toMatchObject({
    code: "LZ-123-456",
    url: node.productLink.split("?")[0],
    price: 120000,
    photo: node.imageUrl,
  });
  expect(rows[0].p.feedCommission).toBeUndefined();
});

test("Giá thấp nhất theo từng sàn không phụ thuộc thứ tự hay điểm bán", () => {
  const [a] = parseLazada([node]).rows;
  const b = {
    p: { ...a.p, url: "https://shopee.vn/product/1/2", price: 320000 },
  };
  const c = {
    p: { ...a.p, url: "https://shopee.vn/product/2/3", price: 110000 },
  };
  expect(pricePicks([b, a, c])).toEqual([c, a]);
  expect(pricePicks([c, b])).toEqual([c]);
  expect(pricePicks([])).toEqual([]);
});

test("Không đọc mạng khi dán văn bản trống hay quá lớn", async () => {
  const { readTrial } = await import("./publicMarket");
  await expect(
    readTrial({ market: "Shopee", keyword: "", pasted: "" }),
  ).rejects.toThrow("chỉ có văn bản");
  await expect(
    readTrial({ market: "Shopee", keyword: "", pasted: "a".repeat(2000001) }),
  ).rejects.toThrow("2 MB");
});
test("Báo đúng trường còn thiếu từ mục có mã", async () => {
  const { scanDiagnostic } = await import("./shopeePage");
  expect(scanDiagnostic([])).toContain("liên kết sản phẩm");
  expect(
    scanDiagnostic([{ productName: "Đèn" }, { imageUrl: "a", priceMin: 100 }]),
  ).toContain("1 thiếu tên, 1 thiếu ảnh, 1 giá không rõ");
});

test("Nhận diện liên kết rút gọn và lọc tham số trước khi đọc đúng sàn", async () => {
  const { listingAddress } = await import("./shopeePage");
  expect(listingAddress("Shopee", "https://vn.shp.ee/rgvqk7an")).toEqual({
    short: true,
    url: "https://vn.shp.ee/rgvqk7an",
  });
  expect(
    listingAddress("Shopee", "https://shopee.vn/product/1/2?ref=abc#x"),
  ).toEqual({ short: false, url: "https://shopee.vn/product/1/2" });
  expect(listingAddress("Lazada", node.productLink)?.short).toBe(false);
  for (const link of [
    node.productLink,
    "https://user@shopee.vn/product/1/2",
    "https://shopee.vn.example.com/product/1/2",
    "http://vn.shp.ee/abc",
    "https://shopee.vn/search",
    "https://vn.shp.ee/",
  ])
    expect(listingAddress("Shopee", link)).toBeUndefined();
});

test("Tách một liên kết từ nội dung chia sẻ, bỏ theo dõi và từ chối sàn lạ", async () => {
  const { sharedListing } = await import("./shopeePage");
  expect(
    sharedListing("Giảm 50% tại Shopee!\nhttps://vn.shp.ee/rgvqk7an?ref=abc"),
  ).toEqual({
    market: "Shopee",
    url: "https://vn.shp.ee/rgvqk7an",
    short: true,
  });
  expect(sharedListing("Xem ngay (" + node.productLink + ")")?.url).toBe(
    node.productLink.split("?")[0],
  );
  expect(
    sharedListing("https://shopee.vn/product/1/2?x=" + "a".repeat(240))?.url,
  ).toBe("https://shopee.vn/product/1/2");
  for (const bad of [
    "https://example.org/?url=https://vn.shp.ee/test",
    "https://shopee.vn.example.org/product/1/2",
    node.productLink + " https://vn.shp.ee/test",
    "http://shopee.vn/product/1/2",
    "https://name@shopee.vn/product/1/2",
  ])
    expect(sharedListing(bad)).toBeUndefined();
});
