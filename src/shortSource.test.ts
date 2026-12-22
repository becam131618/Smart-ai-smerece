import { expect, test } from "vitest";
import { matchSavedOffer, matchShortOffer } from "./shortSource";
const short = "https://vn.shp.ee/Ab12";
const csv =
  "Shop ID,Item ID,Product Name,Price,Image URL,Product Link,Offer Link,Commission Rate\n";
const line = (id: number, link = short) =>
  "12," +
  id +
  ",Tai nghe,200000,https://down-vn.img.susercontent.com/file/test,https://shopee.vn/product/12/" +
  id +
  "," +
  link +
  ",10%";
test("Khớp mã chính xác, bỏ tham số và không gắn link tiếp thị", () => {
  const p = matchShortOffer(
    csv + line(1, short + "3") + "\n" + line(2, short + "?tracking=x"),
    short,
    Date.now(),
  );
  expect(p.code).toBe("SH-12-2");
  expect(p.feedCommission).toBe(10);
  expect(p.url).toBe("https://shopee.vn/product/12/2");
  expect(p.affiliate).toBeUndefined();
});
test("Từ chối liên kết trùng, sai sàn, khác chữ hoa hoặc mã không khớp", () => {
  expect(() =>
    matchShortOffer(csv + line(1) + "\n" + line(2), short, Date.now()),
  ).toThrow(/Nhiều sản phẩm/);
  for (const url of [
    short.toLowerCase(),
    short + "x",
    "https://s.lazada.vn/Ab12",
    "https://s.shopee.vn/Ab12",
    "https://shopee.vn/product/12/1",
  ])
    expect(() => matchShortOffer(csv + line(1), url, Date.now())).toThrow();
  expect(() =>
    matchShortOffer(csv + line(1).replace("/12/1", "/12/2"), short, Date.now()),
  ).toThrow();
});
test("Không đề xuất ưu đãi đã hết hạn từ danh mục lưu trên thiết bị", () => {
  const p = matchShortOffer(csv + line(1), short, 1000);
  expect(() =>
    matchSavedOffer(
      [{ p, shopee: { max: p.price, offerLink: short, ends: 1000 } }],
      short,
      1000,
    ),
  ).toThrow(/hết hạn/);
});
