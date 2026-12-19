import { test, expect } from "vitest";
import { eligibleShopee, firstOffer } from "./firstOffer";
import { renderDraft } from "./content";
import { seed } from "./seed";
import { schema } from "./model";
const p = {
  code: "DEN",
  name: "Đèn đọc sách",
  category: "Đèn",
  price: 125000,
  url: "https://shopee.vn/product/12/34",
};
const data = { ...seed(), products: [p] };
const chosen = {
  url: "https://s.shopee.vn/abc",
  stage: "Đã được duyệt",
  confirmed: true,
  rate: "10,5%",
};
const create = (input: Partial<typeof chosen>) =>
  firstOffer(data, p.code, "Bài Facebook", { ...chosen, ...input }, Date.now());
test("Chỉ nhận sản phẩm ngoài mẫu có đủ mã shop và mã hàng", () => {
  expect(eligibleShopee(p)).toBe(true);
  expect(eligibleShopee({ ...p, origin: "Mẫu" })).toBe(false);
  for (const url of [
    "",
    "https://shopee.vn.evil.test/product/12/34",
    "https://vn.shp.ee/abc",
  ])
    expect(eligibleShopee({ ...p, url })).toBe(false);
});
test("Chờ duyệt vẫn soạn được bài dùng liên kết gốc", () => {
  const d = firstOffer(data, p.code, "Kịch bản TikTok", undefined, Date.now())
    .drafts[0];
  expect(d.affiliate).toBe(false);
  expect(d.link).toBe(p.url);
  expect(d.approved).toBe(false);
});
test("Từ chối hồ sơ chưa duyệt, chưa xác nhận, sai đích hoặc tỷ lệ", () => {
  for (const input of [
    { stage: "Đã gửi hồ sơ" },
    { confirmed: false },
    { url: p.url },
    { url: "https://shopee.vn/product/12/35?ref=test" },
    { url: "https://other.example/abc" },
    { rate: "101%" },
    { rate: "" },
  ])
    expect(() => create(input)).toThrow();
});
test("Lưu đúng mã và đưa công khai hoa hồng vào bài chưa duyệt", () => {
  const patch = create({});
  expect(patch.products[0].affiliate?.rate).toBe(10.5);
  const d = patch.drafts[0];
  expect(d.approved).toBe(false);
  expect(renderDraft(d)).toContain(chosen.url);
  expect(renderDraft(d)).toContain("hoa hồng");
  expect(schema.safeParse({ ...data, ...patch }).success).toBe(true);
  expect(p).not.toHaveProperty("affiliate");
});
test("Chặn hết hạn và dùng chung liên kết với mã khác", () => {
  const expired = {
    ...p,
    shopeeInfo: { source: "Tệp Shopee" as const, checked: 1, ends: 2 },
  };
  const other = { ...p, code: "B", url: chosen.url };
  for (const products of [[expired], [p, other]])
    expect(() =>
      firstOffer({ ...data, products }, p.code, "Bài Facebook", chosen, 2),
    ).toThrow();
});
