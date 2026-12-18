import { test, expect } from "vitest";
import { dong, structuredListing } from "./pageInfo";
import { mainResource } from "./webarchive";

const url = "https://shopee.vn/product/100/200";
const offer = { price: "123000.00", priceCurrency: "VND" };
const item = {
  "@type": "Product",
  name: "Máy xay | Shopee Việt Nam",
  image: [{ url: "/item.png" }],
  offers: offer,
};

test("Lấy tên, giá VND và ảnh từ đúng sản phẩm", () => {
  expect(
    structuredListing(
      { "@graph": [{ "@type": "Organization", name: "Sàn" }, item] },
      url,
    ),
  ).toEqual({
    name: "Máy xay",
    price: 123000,
    photo: "https://shopee.vn/item.png",
  });
  expect(structuredListing([item, item], url)).toBeUndefined();
});
test("Không chọn giá khi có nhiều biến thể, khoảng giá hoặc ngoại tệ", () => {
  for (const offers of [
    [offer, { ...offer, price: "1000" }],
    { ...offer, lowPrice: 500 },
    { ...offer, priceCurrency: "USD" },
  ]) {
    expect(structuredListing({ ...item, offers }, url)?.price).toBeUndefined();
  }
  for (const amount of [0, -1, "12.500", "20,000", "1000-2000", null, Infinity])
    expect(dong(amount, "VND")).toBeUndefined();
  expect(dong(12000, undefined)).toBeUndefined();
});
test("Từ chối bản lưu thiếu hoặc có bảng vị trí sai", () => {
  for (const text of [
    "bplist00",
    "bplist00" + "a".repeat(100),
    "bplist00" + "\0".repeat(60),
    "<script>",
  ]) {
    expect(() => mainResource(new TextEncoder().encode(text).buffer)).toThrow();
  }
});
