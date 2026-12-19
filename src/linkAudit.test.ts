import { expect, test } from "vitest";
import { auditLink } from "./linkAudit";
import { purchase, type Product } from "./model";
import { compose, current } from "./content";
import { review } from "./affiliate";

const base = "https://shopee.vn/product/1/2";
function product(url: string, link: string, network = "Đối tác"): Product {
  return {
    code: "P1",
    name: "Đèn",
    category: "Gia dụng",
    price: 110000,
    url,
    affiliate: { network, url: link, rate: 5 },
  };
}
test.each([
  [base, "https://shopee.vn/den-i.1.2?ref=test", "matched"],
  [base, "https://shopee.vn/product/3/2?ref=test", "blocked"],
  [base + "?model_id=8", base + "?modelid=9", "blocked"],
  [base + "?modelid=8", base + "?modelid=8&modelid=9", "blocked"],
  [base, base, "blocked"],
  [base, "https://vn.shp.ee/test", "manual"],
  [base, "https://shopee.vn.example.org/product/1/2", "manual"],
  [base, "https://lzd.co/test", "blocked"],
  [
    "https://lazada.vn/den-i12-s33.html",
    "https://lazada.vn/den-i12-s34.html",
    "blocked",
  ],
  [
    "https://lazada.vn/den-i12-s33.html",
    "https://lazada.vn/den-i12.html?ref=test",
    "manual",
  ],
  [
    "https://shop.tiktok.com/view/product/12345678",
    "https://shop.tiktok.com/view/product/12345678?ref=test",
    "matched",
  ],
  ["https://droppii.vn/products/den", "https://droppii.vn/abc", "manual"],
  [
    "https://tiki.vn/den-p12.html?spid=10",
    "https://tiki.vn/den-p12.html?spid=11",
    "blocked",
  ],
])("Đối chiếu %s với %s", (url, link, status) => {
  expect(auditLink(product(url, link)).status).toBe(status);
});
test("Loại sai sàn và sai đích cả khi dùng dữ liệu cũ", () => {
  const p = product(base, base + "?ref=test", "Lazada");
  expect(auditLink(p).status).toBe("blocked");
  const d = compose(
    {
      ...p,
      url: "https://lazada.vn/den-i1.html",
      affiliate: { ...p.affiliate!, url: "https://lzd.co/test" },
    },
    "Bài Facebook",
    "",
    "",
  );
  expect(current(d, p)).toBe(false);
  expect(purchase(p)).toMatchObject({ link: base, affiliate: undefined });
  expect(compose(p, "Bài Facebook", "", "").link).toBe(base);
});
test("Chặn đúng thời điểm hết hạn và giữ lại đường dẫn gốc", () => {
  const p = product(base, base + "?ref=test", "Shopee");
  p.shopeeInfo = { source: "Tệp Shopee", checked: 1000, ends: 2000 };
  const input = { ...p.affiliate!, rate: "5", code: p.code };
  expect(review([input], [p], 1999)[0].error).toBe("");
  expect(review([input], [p], 2000)[0].error).toContain("hết hạn");
  expect(purchase(p, 2000)).toEqual({
    expired: true,
    link: base,
    affiliate: undefined,
  });
});
