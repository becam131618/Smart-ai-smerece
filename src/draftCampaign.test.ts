import { test, expect } from "vitest";
import { schema, type Product } from "./model";
import { seed } from "./seed";
import { assignContent } from "./contentAssignment";
import { expandDraft } from "./draftCampaign";
import { plan } from "./schedule";
const p: Product = {
  code: "SH-12-34",
  name: "Loa",
  price: 200000,
  url: "https://shopee.vn/product/12/34",
  category: "Âm thanh",
  origin: "Danh mục",
};
const now = Date.now(),
  start = now + 86400000;
function setup() {
  const data = { ...seed(), products: [p] };
  const next = { ...data, ...assignContent(data, p, "Kịch bản TikTok", now) };
  const d = next.drafts[0];
  d.body = "Lời mở đầu đã sửa";
  d.approved = true;
  return { next, d };
}
test("Giữ đúng nội dung đã duyệt và nhiệm vụ cũ, giao ba việc, không lên lịch", () => {
  const { next, d } = setup();
  const result = schema.parse({ ...next, ...expandDraft(next, d, start, now) });
  expect(result.drafts).toHaveLength(4);
  expect(result.drafts.filter((x) => x.approved)).toMatchObject([d]);
  expect(result.tasks.slice(0, 3).map((t) => t.agent)).toEqual([3, 4, 5]);
  expect(
    result.tasks
      .slice(0, 4)
      .every((t) => t.campaignId === result.drafts[0].campaign?.id),
  ).toBe(true);
  expect(result.posts).toEqual([]);
  expect(() => expandDraft(result, result.drafts[1], start, now)).toThrow();
});
test("Không nhận bài đã có lịch, chưa duyệt, sản phẩm đổi giá hoặc nhân viên nghỉ", () => {
  const { next, d } = setup();
  const posts = plan(next, d, ["TikTok"], start);
  expect(() => expandDraft({ ...next, posts }, d, start, now)).toThrow();
  expect(() =>
    expandDraft({ ...next, products: [{ ...p, price: 1 }] }, d, start, now),
  ).toThrow();
  next.agents[5].active = false;
  expect(() => expandDraft(next, d, start, now)).toThrow(/tạm dừng/);
  next.agents[5].active = true;
  d.approved = false;
  expect(() => expandDraft(next, d, start, now)).toThrow();
});
test("Kiểm tra thời gian và hạn ưu đãi đến ngày cuối", () => {
  const { next, d } = setup();
  expect(() => expandDraft(next, d, now, now)).toThrow(/tương lai/);
  next.products = [
    {
      ...p,
      shopeeInfo: {
        source: "API Shopee",
        checked: now,
        ends: start + 86400000,
      },
    },
  ];
  expect(() => expandDraft(next, d, start, now)).toThrow(/hết hạn/);
});
