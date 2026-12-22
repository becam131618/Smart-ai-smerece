import { expect, test } from "vitest";
import { bundle, slot } from "./campaign";
import { draftCheck, draftMarket } from "./draftCheck";
import { priceDeadline } from "./priceDeadline";
import type { PublicBatch } from "./publicMarket";
const now = Date.parse("2026-06-01T10:00:00+07:00");
const p = {
  code: "A1",
  url: "https://shopee.vn/product/12/34",
  name: "Tai nghe",
  category: "Điện tử",
  price: 150000,
};
const [, d] = bundle(p, now + 3600000, "", "");
const at = slot(d)!.at;
const batch: PublicBatch = {
  market: "Shopee",
  rows: [{ p }],
  unavailable: [],
  diagnostic: "",
  invalid: 0,
  source: "Test",
};
test("Ngày cuối của giá tính hết ngày theo giờ Việt Nam", () => {
  expect(priceDeadline("2026-06-01")).toBe(Date.parse("2026-06-01T17:00:00Z"));
  expect(priceDeadline("2026-06-01T10:00:00+07:00")).toBe(now);
  for (const v of [null, 0, "2026-02-29", "2026-06-01T10:00:00"])
    expect(priceDeadline(v)).toBeUndefined();
});
test("So hạn ưu đãi với lúc duyệt và giờ đăng từng kênh", () => {
  const check = (ends: number) =>
    draftCheck(
      { ...p, shopeeInfo: { checked: now, ends, source: "API Shopee" } },
      d,
      now,
    );
  expect(check(now)).toContain("đã hết hạn");
  expect(check(at)).toContain("giờ đăng");
  expect(check(at + 1)).toBe("");
  expect(
    draftCheck(p, d, now, {
      ...batch,
      rows: [{ p, publicTerms: { validUntil: at, inStock: true } }],
    }),
  ).toContain("hết hiệu lực");
});
test("Đối chiếu đúng mã sàn kể cả khi mã kho riêng, ưu tiên báo hết hàng", () => {
  expect(draftCheck(p, d, now, batch)).toBe("");
  expect(
    draftCheck(p, d, now, { ...batch, unavailable: ["SH-12-34"] }),
  ).toContain("hết hàng");
  expect(draftCheck(p, d, now, { ...batch, market: "Lazada" })).not.toBe("");
  expect(
    draftCheck(p, d, now, {
      ...batch,
      rows: [{ p: { ...p, url: p.url + "5" } }],
    }),
  ).not.toBe("");
  expect(draftCheck(p, d, now, { ...batch, rows: [{ p }, { p }] })).not.toBe(
    "",
  );
  expect(
    draftCheck(p, d, now, { ...batch, rows: [{ p: { ...p, price: 140000 } }] }),
  ).toContain("khác giá kho");
});
test("Bỏ qua mẫu, kiểm tra cả Shopee và Lazada", () => {
  expect(draftMarket({ ...p, origin: "Mẫu" })).toBeUndefined();
  expect(draftMarket(p)).toBe("Shopee");
  const laz = {
    ...p,
    url: "https://www.lazada.vn/products/den-i456-s700.html",
  };
  expect(draftMarket(laz)).toBe("Lazada");
  expect(
    draftCheck(laz, d, now, {
      ...batch,
      market: "Lazada",
      unavailable: ["LZ-456-700"],
    }),
  ).toContain("hết hàng");
});
