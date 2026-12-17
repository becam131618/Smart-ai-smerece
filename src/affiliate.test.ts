import { test, expect } from "vitest";
import { review, affiliateRows } from "./affiliate";
import { seed } from "./seed";
import { schema } from "./model";
const row = {
  code: "SP001",
  url: "https://example.org/item?ref=abc",
  network: "Mẫu",
  rate: "8,5%",
};
test("Ghép CSV theo mã và giữ liên kết gốc sau sao lưu", () => {
  const d = seed();
  d.products[0].url = "https://example.org/original";
  const input = affiliateRows(
    "Mã sản phẩm;Nền tảng;Liên kết tiếp thị;Hoa hồng\nsp001;Mẫu;https://example.org/item?ref=abc;8,5%",
  );
  const next = review(input, d.products)[0].product!;
  expect(next.url).toBe(d.products[0].url);
  expect(next.affiliate.rate).toBe(8.5);
  d.products[0] = next;
  expect(schema.parse(JSON.parse(JSON.stringify(d)))).toEqual(d);
});
test("Loại liên kết trùng giữa hai mã và mã lặp", () => {
  const d = seed();
  for (const second of [
    { ...row, url: "https://example.org/other" },
    { ...row, code: "SP002" },
  ]) {
    expect(review([row, second], d.products).every((r) => r.error)).toBe(true);
  }
});
test("Loại tỷ lệ sai, URL nguy hiểm và mã ngoài kho", () => {
  for (const patch of [
    { rate: "" },
    { rate: "101%" },
    { url: "javascript:alert(1)" },
    { url: "https://a:b@example.org" },
    { code: "MISS" },
  ]) {
    expect(
      review([{ ...row, ...patch }], seed().products)[0].product,
    ).toBeUndefined();
  }
});
test("Phát hiện sai mã sàn trên URL đầy đủ", () => {
  const d = seed();
  d.products[0].url = "https://shopee.vn/product/1/2";
  expect(
    review([{ ...row, url: "https://shopee.vn/product/1/3" }], d.products)[0]
      .error,
  ).toContain("khác sản phẩm");
});
