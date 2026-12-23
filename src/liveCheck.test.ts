import { test, expect, vi } from "vitest";
import { probeMarket } from "./liveCheck";
import type { PublicBatch } from "./publicMarket";
import { SourceReadError } from "./sourceFailure";
const p = {
  name: "Tai nghe",
  code: "SH-12-34",
  url: "https://shopee.vn/product/12/34",
  category: "Công nghệ",
  price: 150000,
  photo: "https://down-vn.img.susercontent.com/file/test",
  origin: "Danh mục" as const,
};
const batch: PublicBatch = {
  market: "Shopee",
  live: true,
  rows: [{ p }],
  unavailable: [],
  invalid: 0,
  diagnostic: "",
  source: "Trang Shopee",
};
test("bỏ bản lưu, trang khác sàn và sản phẩm không đúng từ khóa", async () => {
  for (const changed of [
    { live: false },
    { market: "Lazada" as const },
    { rows: [{ p: { ...p, name: "Loa" } }] },
  ]) {
    const read = vi.fn(async () => ({ ...batch, ...changed }));
    expect((await probeMarket("Shopee", read)).product).toBeUndefined();
    expect(read).toHaveBeenCalledTimes(1);
  }
});
test("không báo khớp nếu sản phẩm hết hàng hoặc trang chi tiết bị giới hạn", async () => {
  const read = vi
    .fn<() => Promise<PublicBatch>>()
    .mockResolvedValueOnce(batch)
    .mockResolvedValueOnce({ ...batch, unavailable: [p.code] });
  expect((await probeMarket("Shopee", read)).detail).toContain("hết hàng");
  read
    .mockResolvedValueOnce(batch)
    .mockRejectedValueOnce(new SourceReadError("limited"));
  expect((await probeMarket("Shopee", read)).detail).toContain("giới hạn");
});
