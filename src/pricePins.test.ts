import { expect, test, vi } from "vitest";
import { pinOf, checkPins, editPins, comparePrice } from "./pricePins";
import type { PublicBatch } from "./publicMarket";
const pin = (id: number) =>
  pinOf(
    {
      code: "LOCAL",
      name: "Tai nghe",
      price: 120000,
      category: "Khác",
      url: "https://shopee.vn/product/12/" + id + "?ref=abc",
      photo: "https://down-vn.img.susercontent.com/file/test",
      feedCommission: 5,
    },
    100,
  );
const batch: PublicBatch = {
  market: "Shopee",
  rows: [],
  unavailable: [],
  invalid: 0,
  diagnostic: "",
  source: "Trang Shopee",
};
test("Theo dõi đúng mã nguồn, loại tham số và dữ liệu ngoài phạm vi", () => {
  const first = pin(1);
  expect(first.p.code).toBe("SH-12-1");
  expect(first.p.url).not.toContain("?");
  expect(first.p).not.toHaveProperty("feedCommission");
  const full = [1, 2, 3, 4, 5].map(pin);
  expect(editPins(full, first, false)).toHaveLength(5);
  expect(editPins(full, first, true)).toHaveLength(4);
  expect(() => editPins(full, pin(6), false)).toThrow("Đã đủ");
});
test("Kiểm tra riêng từng mã, phân biệt lỗi, hết hàng và thay đổi giá", async () => {
  const read = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValueOnce({ ...batch, unavailable: ["SH-12-2"] })
    .mockResolvedValueOnce({
      ...batch,
      rows: [{ p: { ...pin(3).p, price: 80000 } }],
    });
  const result = await checkPins([pin(1), pin(2), pin(3)], read);
  expect(result.warnings[0]).toContain("Chưa đọc");
  expect(result.warnings[1]).toContain("hết hàng");
  expect(result.warnings[2]).toContain("Giảm 40.000");
  expect(result.batches.flatMap((b) => b.rows)).toHaveLength(1);
  expect(comparePrice(100, 120)).toContain("Tăng 20");
  expect(comparePrice(100, 100)).toContain("không đổi");
  await expect(
    checkPins([pin(1)], async () => ({ ...batch, rows: [{ p: pin(2).p }] })),
  ).rejects.toThrow("Không khớp mã");
});
