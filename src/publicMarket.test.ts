import { test, expect } from "vitest";
import { parseLazada, lazadaLink } from "./lazadaPage";
import { searchAddress } from "./publicMarket";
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
