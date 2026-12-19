import { expect, test } from "vitest";
import { seed } from "./seed";
import { schema } from "./model";
import { handoff, planTeam, teamDrafts } from "./handoff";
import { startOfferCampaign } from "./campaignStart";
import { renderDraft } from "./content";
const p = {
  code: "MOI",
  name: "Tai nghe đen",
  price: 150000,
  category: "Âm thanh",
  url: "https://shopee.vn/product/12/34",
};
const brief = { audience: "sinh viên", highlight: "Màu đen", budget: 100000 };
test("Lưu kho cùng bước đầu và chuyển đúng bản xem thử sang bước 4", async () => {
  const data = seed();
  const plan = await planTeam(p);
  const previews = teamDrafts(plan, brief).map(renderDraft);
  let saved = schema.parse({
    ...data,
    ...startOfferCampaign(data, plan, brief),
  });
  expect(saved.products[0].code).toBe(p.code);
  expect(saved.drafts).toHaveLength(data.drafts.length);
  expect(saved.tasks.length).toBe(data.tasks.length + 1);
  expect(() => startOfferCampaign(saved, plan)).toThrow(/tồn tại/);
  for (let i = 0; i < 3; i++)
    saved = schema.parse({
      ...saved,
      ...handoff(saved, plan, {
        type: "approve",
        id: saved.teams[0].tasks.at(-1)!,
      }),
    });
  expect(saved.drafts.slice(0, 2).map(renderDraft)).toEqual(previews);
  expect(saved.drafts.slice(0, 2).every((d) => !d.approved)).toBe(true);
  expect(saved.posts).toEqual(data.posts);
});
test("Chặn trùng URL, ưu đãi hết hạn, tên gắn URL và nhân viên tạm dừng trước khi lưu", async () => {
  const data = seed(),
    plan = await planTeam(p);
  expect(() =>
    startOfferCampaign({ ...data, products: [{ ...p, code: "CU" }] }, plan),
  ).toThrow(/tồn tại/);
  expect(() =>
    startOfferCampaign(data, {
      ...plan,
      product: {
        ...p,
        shopeeInfo: { source: "API Shopee", checked: 0, ends: 1 },
      },
    }),
  ).toThrow(/hết hạn/);
  expect(() =>
    startOfferCampaign(data, {
      ...plan,
      product: { ...p, name: "https://example.org" },
    }),
  ).toThrow(/liên kết/);
  data.agents[0].active = false;
  expect(() => startOfferCampaign(data, plan)).toThrow(/tạm dừng/);
  expect(data.products.some((x) => x.code === p.code)).toBe(false);
});
