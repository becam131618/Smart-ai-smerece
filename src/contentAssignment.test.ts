import { test, expect } from "vitest";
import { schema, type Product } from "./model";
import { seed } from "./seed";
import {
  assignedDraft,
  assignContent,
  pendingContent,
} from "./contentAssignment";
const p: Product = {
  code: "SH-12-34",
  name: "Loa",
  price: 200000,
  url: "https://shopee.vn/product/12/34",
  category: "Âm thanh",
  origin: "Danh mục",
};
const data = { ...seed(), products: [p] };
const format = "Bài Facebook";
test("Giao một lần, lưu nhiệm vụ cùng nháp, mở lại sau khôi phục", () => {
  const next = schema.parse({
    ...data,
    ...assignContent(data, p, format, 1234),
  });
  const task = next.tasks[0],
    draft = next.drafts[0];
  expect(task.agent).toBe(3);
  expect(next.agents[3].history[0]).toContain(p.code);
  expect(assignedDraft(next, task)).toBe(draft);
  expect(draft).toMatchObject({ approved: false, link: p.url, price: p.price });
  expect(next.posts).toEqual(data.posts);
  expect(pendingContent(next, next.products[0], format)).toBe(draft);
  expect(() => assignContent(next, next.products[0], format, 1235)).toThrow(
    /Đã có/,
  );
  expect(assignedDraft({ ...next, drafts: [] }, task)).toBeNull();
  expect(pendingContent(next, { ...p, price: 999 }, format)).toBeUndefined();
  expect(pendingContent(next, p, "Kịch bản TikTok")).toBeUndefined();
});
test("Chặn giao khi tạm dừng, mẫu, đã xóa hoặc hết ưu đãi", () => {
  const inactive = seed();
  inactive.agents[3].active = false;
  expect(() =>
    assignContent({ ...inactive, products: [p] }, p, format, 100),
  ).toThrow(/tạm dừng/);
  expect(() =>
    assignContent({ ...data, products: [] }, p, format, 100),
  ).toThrow();
  for (const item of [
    seed().products[0],
    { ...p, name: "https://example.org" },
    {
      ...p,
      shopeeInfo: { source: "API Shopee" as const, checked: 1, ends: 100 },
    },
  ])
    expect(() =>
      assignContent({ ...data, products: [item] }, item, format, 100),
    ).toThrow();
});
