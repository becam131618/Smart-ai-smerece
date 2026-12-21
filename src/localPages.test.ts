import { test, expect } from "vitest";
import { combinePages, readLocalPages } from "./localPages";
import type { PublicBatch } from "./publicMarket";

const product = {
  code: "SH-1-2",
  name: "Tai nghe",
  origin: "Danh mục" as const,
  category: "Công nghệ",
  price: 120000,
  url: "https://shopee.vn/product/1/2",
  photo: "https://down-vn.img.susercontent.com/file/a",
};
const page: PublicBatch = {
  market: "Shopee",
  source: "Trang Shopee",
  rows: [{ p: product }],
  invalid: 0,
  unavailable: [],
  diagnostic: "",
};
test("Giữ một kết quả cho cùng mã và giá, loại giá mâu thuẫn bất kể thứ tự", () => {
  const other = { ...page, rows: [{ p: { ...product, price: 140000 } }] };
  expect(combinePages([page, page]).batches[0].rows).toHaveLength(1);
  for (const pages of [
    [page, other],
    [other, page, page],
  ]) {
    const result = combinePages(pages);
    expect(result.batches[0].rows).toHaveLength(0);
    expect(result.warnings.join(" ")).toContain("giá khác nhau");
  }
});
test("Cảnh báo ngừng bán luôn được ưu tiên giữa các bản lưu", () => {
  const soldOut = { ...page, rows: [], unavailable: [product.code] };
  for (const pages of [
    [page, soldOut],
    [soldOut, page],
  ]) {
    const batch = combinePages(pages).batches[0];
    expect(batch.rows).toHaveLength(0);
    expect(batch.unavailable).toEqual([product.code]);
  }
});
test("Chặn tệp quá hạn mức trước khi đọc và báo bản sao thiếu ảnh", async () => {
  const markets = ["Shopee" as const];
  const file = new File(["x"], "item.html");
  await expect(
    readLocalPages({ markets, input: Array(6).fill(file) }),
  ).rejects.toThrow("1–5");
  await expect(readLocalPages({ markets, input: "" })).rejects.toThrow(
    "thiếu ảnh",
  );
});
