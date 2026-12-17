import { test, expect } from "vitest";
import { parseShare, identify, rank, duplicate } from "./scout";
import { seed } from "./seed";
test("Shopee giữ liên kết đầy đủ và nhận diện mã", () => {
  const url = "https://shopee.vn/Tai-nghe-i.12.34?utm_source=abc";
  const p = parseShare("Tai nghe mới với giá 125.000₫ " + url);
  expect(p).toMatchObject({
    name: "Tai nghe mới",
    code: "SH-12-34",
    category: "Công nghệ",
    price: 125000,
    url,
  });
  expect(
    duplicate({ ...p, code: "B", url: "https://shopee.vn/product/12/34" }, [p]),
  ).toBe(true);
});
test("Tách mã Lazada, TikTok Shop và tên từ đường dẫn", () => {
  expect(
    parseShare("https://www.lazada.vn/products/Quat-mini-i123-s456.html"),
  ).toMatchObject({ name: "Quat mini", code: "LZ-123-456", price: 0 });
  expect(
    identify("https://shop.tiktok.com/view/product/1234567"),
  ).toMatchObject({ market: "TikTok Shop", code: "TT-1234567" });
});
test("Không nhận nhầm miền hoặc đoán giá", () => {
  expect(identify("https://shopee.vn.example.org/").market).not.toBe("Shopee");
  expect(parseShare("120.000đ 99.000đ https://s.shopee.vn/abc").price).toBe(0);
  expect(() => parseShare("https://a:b@example.org")).toThrow();
  expect(() => parseShare("javascript:alert(1)")).toThrow();
});
test("Lọc sản phẩm mới theo giá và hoa hồng", () => {
  const [a, b] = seed().products;
  expect(rank([a, b, b], [], "cong nghe", 350000, 0)).toEqual([b]);
  expect(rank([a, b], [b], "", 350000, 0)).toEqual([]);
  expect(rank([a, b], [], "", 0, 5)).toEqual([]);
});
test("Ưu tiên tiền hoa hồng mỗi đơn, đưa mục thiếu tỷ lệ xuống cuối", () => {
  const [a, b, c] = seed().products;
  const rows = [
    { ...a, price: 100000, feedCommission: 20 },
    { ...b, price: 300000, feedCommission: 10 },
    { ...c, price: 50000 },
  ];
  expect(rank(rows, [], "", 0, 0, "income")).toEqual([
    rows[1],
    rows[0],
    rows[2],
  ]);
  expect(rank(rows, [], "", 200000, 10, "income")).toEqual([rows[0]]);
  expect(rank(rows, [], "", 0, 0, "price")[0]).toEqual(rows[2]);
});
