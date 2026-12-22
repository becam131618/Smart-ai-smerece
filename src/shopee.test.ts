import { test, expect } from "vitest";
import { listingIds, parseShopee, privateHost, readShopeeFile } from "./shopee";
import { parseRequest, shortlist } from "./discovery";

const offer = {
  productLink: "https://shopee.vn/product/12/34?tracking=test",
  shopId: 12,
  itemId: "34",
  shopName: "Cửa hàng thử",
  productName: "Tai nghe thử",
  priceMin: "250000.00",
  priceMax: 310000,
  commissionRate: "0.125",
  sales: 234,
  ratingStar: "4.80",
  imageUrl: "https://down-vn.img.susercontent.com/file/test",
  offerLink: "https://s.shopee.vn/test",
};
test("Khớp mã, giá, hoa hồng và liên kết riêng từ kết quả Shopee", () => {
  const { rows } = parseShopee([offer]);
  expect(rows[0]).toMatchObject({
    p: {
      code: "SH-12-34",
      url: "https://shopee.vn/product/12/34",
      seller: offer.shopName,
      photo: offer.imageUrl,
      price: 250000,
      feedCommission: 12.5,
    },
    sold: 234,
    rating: 4.8,
    shopee: { max: 310000, offerLink: offer.offerLink },
  });
  expect(rows[0].p.affiliate).toBeUndefined();
  expect(
    shortlist(
      rows,
      [],
      parseRequest("Tai nghe Shopee dưới 300k hoa hồng từ 10%"),
    ),
  ).toHaveLength(1);
  expect(
    shortlist(rows, [], parseRequest("Tai nghe có lượt bán tăng")),
  ).toHaveLength(0);
});
test("Bỏ ID sai, ảnh giả mạo, giá lỗi, hàng mẫu, ngoài kỳ và trùng lặp", () => {
  const wrong = [
    { itemId: 35 },
    { shopId: 11 },
    { productLink: "https://shopee.vn.example.org/product/12/34" },
    { productLink: "bad" },
    { imageUrl: "https://example.org/file/1" },
    { imageUrl: "bad" },
    { priceMax: 100 },
    { origin: "Mẫu" },
    { commissionRate: 11 },
    { periodEndTime: 2000 },
    { periodStartTime: 5000 },
  ];
  const result = parseShopee(
    [...wrong.map((p) => ({ ...offer, ...p })), offer, offer],
    3000000,
  );
  expect(result.invalid).toBe(wrong.length + 1);
  expect(result.rows).toHaveLength(1);
});
test("Không tự gắn link lạ, link sai mã hoặc suy đoán hoa hồng", () => {
  for (const offerLink of [
    "https://shopee.vn/product/12/35?tracking=id",
    "https://s.shopee.vn.evil.test/abc",
    "http://s.shopee.vn/abc",
    "bad",
  ]) {
    const row = parseShopee([{ ...offer, commissionRate: null, offerLink }])
      .rows[0];
    expect(row.p.feedCommission).toBeUndefined();
    expect(row.shopee?.offerLink).toBeUndefined();
  }
});
test("Phân biệt phần trăm CSV với hệ số JSON, giữ luồng tệp cũ", () => {
  const csv =
    "Shop ID,Item ID,Product Name,Price,Commission Rate,Image URL,Product Link\n12,34,Tai nghe,250000,12.5%," +
    offer.imageUrl +
    "," +
    offer.productLink;
  const json = JSON.stringify({ data: { productOfferV2: { nodes: [offer] } } });
  for (const text of [csv, json])
    expect(readShopeeFile(text)?.rows[0].p.feedCommission).toBe(12.5);
  expect(readShopeeFile("sku,name,price\nX,Y,10")).toBeUndefined();
  expect(readShopeeFile("[]")).toBeUndefined();
});
test("Không yêu cầu mã ghép nối trên trang công khai", () => {
  expect(privateHost("https://becam131618.github.io")).toBeUndefined();
  expect(privateHost("http://127.0.0.1:4317")).toBe("local");
  expect(privateHost("https://pc.test.ts.net")).toBe("phone");
  expect(privateHost("https://pc.test.ts.net.example.org")).toBeUndefined();
});

test("Chỉ ghép nối tên miền HTTPS và mã riêng đúng định dạng", async () => {
  const { gatewayOrigin, validPairToken } = await import("./shopee");
  expect(gatewayOrigin("https://API.example.org/")).toBe(
    "https://api.example.org",
  );
  for (const url of [
    "http://api.example.org",
    "https://name@api.example.org",
    "https://api.example.org/token",
    "https://api.example.org?x",
    "https://api.example.org#key",
    "https://127.0.0.1",
    "https://api.example.org:440",
  ])
    expect(gatewayOrigin(url)).toBeUndefined();
  expect(validPairToken("a".repeat(43))).toBe(true);
  expect(validPairToken("a".repeat(42))).toBe(false);
});
test("Tra chính xác Shopee chỉ giữ mã cửa hàng và sản phẩm", () => {
  for (const raw of [
    "SH-12-34",
    offer.productLink,
    "https://www.shopee.vn/Tai-nghe-i.12.34?ref=123#test",
  ])
    expect(listingIds(raw)).toEqual({ shopId: "12", itemId: "34" });
  for (const raw of [
    "https://vn.shp.ee/abc",
    "https://shopee.vn.example.org/product/12/34",
    "https://shopee.vn/a-i.45.33-i.12.34",
    "SH-0-34",
    "SH-12-9223372036854775808",
    "http://shopee.vn/product/12/34",
  ])
    expect(() => listingIds(raw)).toThrow();
});
