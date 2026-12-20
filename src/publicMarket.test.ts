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
