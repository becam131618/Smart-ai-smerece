import { pendingHandoffs, resumeCampaign } from "./proposalCampaign";
import { test, expect } from "vitest";
import { schema } from "./model";
import { seed } from "./seed";
import { assignResearch } from "./publicResearch";
import { publicStock } from "./publicStock";
import { plannedStart } from "./proposalCampaign";

const now = Date.now();
const input = {
  price: "135000",
  variant: "Trắng",
  seller: "Shop A",
  confirmed: true,
};
const p = {
  code: "SH-1-2",
  name: "Đèn bàn",
  url: "https://shopee.vn/product/1/2",
  category: "Gia dụng",
  origin: "Danh mục" as const,
  photo: "https://down-vn.img.susercontent.com/file/a",
  price: 150000,
};
function setup() {
  const data = seed();
  return schema.parse({ ...data, ...assignResearch(data, { p }, now) });
}
test("Nhập kho giữ giá gốc trong báo cáo, không tự gắn hoa hồng", () => {
  const data = setup();
  const next = schema.parse({
    ...data,
    ...publicStock(data, data.tasks[0], input, now),
  });
  expect(next.products[0]).toMatchObject({
    ...p,
    price: 135000,
    name: "Đèn bàn · Trắng",
    seller: "Shop A",
  });
  expect(next.products[0].affiliate).toBeUndefined();
  expect(next.tasks[0].publicListing?.price).toBe(150000);
  expect(next.tasks[0].stage).toBe("Hoàn thành");
  expect(next.agents[2].history[0]).toContain(p.code);
  expect(next.drafts).toEqual(data.drafts);
  expect(() => publicStock(next, next.tasks[0], input, now)).toThrow();
});
test("Tạo 4 nháp chờ duyệt và 2 nhiệm vụ cùng chiến dịch", () => {
  const data = setup();
  const next = schema.parse({
    ...data,
    ...publicStock(
      data,
      data.tasks[0],
      { ...input, start: plannedStart(now) },
      now,
    ),
  });
  expect(next.drafts.length).toBe(data.drafts.length + 4);
  expect(next.tasks.slice(0, 3).map((t) => t.agent)).toEqual([3, 4, 1]);
  expect(
    next.tasks.slice(0, 3).every((t) => t.campaignId === next.drafts[0].id),
  ).toBe(true);
  expect(next.posts).toEqual(data.posts);
});
test("Chặn giá lỗi, thiếu xác nhận, trùng kho, tạm dừng và báo cáo đã đổi", () => {
  const data = setup(),
    task = data.tasks[0];
  for (const bad of [
    { price: "0" },
    { price: "1e5" },
    { confirmed: false },
    { start: now },
  ])
    expect(() => publicStock(data, task, { ...input, ...bad }, now)).toThrow();
  expect(() => publicStock(data, { ...task }, input, now)).toThrow();
  expect(() =>
    publicStock(
      { ...data, products: [{ ...p, code: "DIFFERENT" }] },
      task,
      input,
      now,
    ),
  ).toThrow();
  data.agents[4].active = false;
  expect(() =>
    publicStock(data, task, { ...input, start: plannedStart(now) }, now),
  ).toThrow();
  expect(publicStock(data, task, input, now).products[0].price).toBe(135000);
  data.agents[2].active = false;
  expect(() => publicStock(data, task, input, now)).toThrow();
});

test("Bàn giao sau khi tải lại dùng đúng phân loại và giá mới, chỉ một lần", () => {
  const data = setup();
  const saved = schema.parse({
    ...data,
    ...publicStock(data, data.tasks[0], input, now),
  });
  const product = saved.products.shift()!;
  product.price = 139000;
  saved.products.push(product);
  const task = saved.tasks[0];
  const start = plannedStart(now);
  expect(pendingHandoffs(saved)).toHaveLength(1);
  const patch = resumeCampaign(saved, task, now, start);
  expect(patch.products).toEqual(saved.products);
  expect(patch.drafts.slice(0, 4).every((d) => d.code === p.code)).toBe(true);
  expect(
    patch.tasks.slice(0, 3).every((t) => t.campaignId === patch.drafts[0].id),
  ).toBe(true);
  const next = schema.parse({ ...saved, ...patch });
  expect(next.posts).toEqual(data.posts);
  expect(pendingHandoffs(next)).toEqual([]);
  expect(() => resumeCampaign(next, next.tasks[2], now, start)).toThrow();
  expect(() =>
    resumeCampaign({ ...saved, drafts: patch.drafts }, task, now, start),
  ).toThrow();
  expect(() => resumeCampaign(saved, { ...task }, now, start)).toThrow();
  delete task.approvedStock;
  expect(pendingHandoffs(schema.parse(saved))).toHaveLength(1);
  task.result = "Đã xem";
  expect(pendingHandoffs(saved)).toEqual([]);
});
test("Chặn đổi nguồn, nhà bán, phân loại, giờ sai, hết hạn và tạm dừng", () => {
  const data = setup();
  const saved = schema.parse({
    ...data,
    ...publicStock(data, data.tasks[0], input, now),
  });
  const task = saved.tasks[0],
    start = plannedStart(now);
  for (const change of [
    { url: "https://shopee.vn/product/1/3" },
    { name: p.name },
    { seller: "Shop B" },
    { shopeeInfo: { checked: now, source: "API Shopee" as const, ends: now } },
  ]) {
    expect(() =>
      resumeCampaign(
        { ...saved, products: [{ ...saved.products[0], ...change }] },
        task,
        now,
        start,
      ),
    ).toThrow();
  }
  expect(() => resumeCampaign(saved, task, now, now)).toThrow();
  for (const i of [0, 2, 3, 4]) {
    saved.agents[i].active = false;
    expect(() => resumeCampaign(saved, task, now, start)).toThrow();
    saved.agents[i].active = true;
  }
});
