import { expect, test } from "vitest";
import { prepareOffer } from "./offerDraft";
import { seed } from "./seed";
import { schema } from "./model";
import { renderDraft } from "./content";

const data = seed();
const p = {
  ...data.products[0],
  code: "NEW",
  name: "Tai nghe · Đen",
  price: 150000,
  url: "https://example.org/item",
};
test("Lưu cùng lúc đúng phiên bản và bài chưa duyệt, giữ dữ liệu cũ", () => {
  const patch = prepareOffer(data, p, "Kịch bản TikTok");
  const restored = schema.parse({ ...data, ...patch });
  const d = restored.drafts[0];
  expect(d).toMatchObject({
    code: p.code,
    name: p.name,
    price: p.price,
    link: p.url,
    affiliate: false,
    approved: false,
  });
  expect(d.body).toContain(p.name);
  expect(restored.products.slice(1)).toEqual(data.products);
  expect(restored.posts).toEqual(data.posts);
});
test("Công khai hoa hồng khi có liên kết đã gắn", () => {
  const affiliate = {
    url: "https://example.org/promo",
    network: "Test",
    rate: 10,
  };
  const d = prepareOffer(data, { ...p, affiliate }, "Bài Facebook").drafts[0];
  expect(renderDraft(d)).toContain(affiliate.url);
  expect(renderDraft(d)).toContain("có thể nhận hoa hồng");
});
test("Chặn sản phẩm trùng và URL bị chèn vào tiêu đề", () => {
  const saved = { ...data, ...prepareOffer(data, p, "Bài Facebook") };
  for (const item of [
    p,
    { ...p, code: "OTHER" },
    { ...p, url: "https://example.org/other" },
  ])
    expect(() => prepareOffer(saved, item, "Bài Facebook")).toThrow(
      /đã tồn tại/,
    );
  expect(() =>
    prepareOffer(
      data,
      { ...p, name: "Đèn https://example.org" },
      "Bài Facebook",
    ),
  ).toThrow(/liên kết/);
});
