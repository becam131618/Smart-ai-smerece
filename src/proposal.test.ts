import { pendingHandoffs, resumeCampaign } from "./proposalCampaign";
import { plannedStart, proposalCampaign } from "./proposalCampaign";
import { backupFile } from "./backup";
import { test, expect } from "vitest";
import { schema } from "./model";
import { seed } from "./seed";
import { parseFeed, type Feed } from "./marketFeeds";
import { sourceAssignment, sourceBrief } from "./sourceBrief";
import { matchProposal, stockDecision } from "./proposal";

const now = Date.parse("2026-06-18T04:00:00Z");
const items = parseFeed(
  "Lazada",
  "SKU,Product Name,Product URL,Sale Price,Main Image,Commission Rate,Sold Previous 7d,Sold 7d,Period End\nA,Đèn,https://lazada.vn/products/den-i123.html,120000,https://example.org/den.jpg,10%,20,40,2026-06-17",
  now,
);
const feed: Feed = { market: "Lazada", items, at: now, count: 1 };
const [row] = sourceBrief([feed], undefined, [], now);
const data = schema.parse({ ...seed(), ...sourceAssignment(seed(), row, now) });
const task = data.tasks[0];
const check = { feed, items, at: now };
const p = items[0].p;
test("Bản sao lưu cũ không có đề xuất vẫn đọc được. Bản mới giữ ảnh và số bán", async () => {
  expect(
    schema.parse(JSON.parse(await backupFile(data).text())).tasks[0].proposal,
  ).toEqual(task.proposal);
  const old = seed();
  expect(schema.parse(old).tasks).toEqual(old.tasks);
  expect(task.proposal?.photo).toBe(p.photo);
  expect(task.result).toContain("12.000 ₫");
  expect(
    schema.safeParse({
      ...data,
      tasks: [
        { ...task, proposal: { ...task.proposal, photo: "javascript:wrong" } },
      ],
    }).success,
  ).toBe(false);
});
test("Duyệt theo giá và hoa hồng mới, không tự gắn liên kết", () => {
  const next = {
    ...check,
    items: [{ p: { ...p, price: 130000, feedCommission: 15 } }],
  };
  const patch = stockDecision(data, task, next, now, 130000, "");
  const saved = schema.parse({ ...data, ...patch });
  expect(saved.products[0].price).toBe(130000);
  expect(saved.products[0].affiliate).toBeUndefined();
  expect(saved.tasks[0].stage).toBe("Hoàn thành");
  expect(saved.tasks[0].result).toContain("19.500 ₫");
  expect(saved.tasks[0].proposal?.price).toBe(120000);
  expect(() =>
    stockDecision(saved, saved.tasks[0], next, now, 130000, ""),
  ).toThrow();
});
test("Không duyệt khi thông tin định danh, mức tăng, thời hạn hoặc quyền không đủ", () => {
  for (const change of [
    { seller: "khác" },
    { url: "https://lazada.vn/products/den-i124.html" },
    { name: "Khác" },
    { code: "B" },
    { feedCommission: 0 },
    { weeklySales: undefined },
    { weeklySales: { ...p.weeklySales!, current: 15 } },
  ]) {
    expect(() =>
      matchProposal(
        task,
        { ...check, items: [{ p: { ...p, ...change } }] },
        [],
        now,
      ),
    ).toThrow();
  }
  expect(() => matchProposal(task, check, [p], now)).toThrow("trong kho");
  expect(() => matchProposal(task, check, [], now + 300001)).toThrow(
    "kiểm tra lại",
  );
  expect(() =>
    matchProposal(
      task,
      { ...check, items: [{ p, shopee: { max: p.price, ends: now } }] },
      [],
      now,
    ),
  ).toThrow("hết hạn");
  expect(() =>
    stockDecision(
      { ...data, agents: data.agents.map((a) => ({ ...a, active: false })) },
      task,
      check,
      now,
      p.price,
      "",
    ),
  ).toThrow();
});
test("Đối chiếu Shopee cần tên phân loại và giá đúng, báo rủi ro đánh giá thấp", () => {
  const rows = parseFeed(
    "Shopee",
    "Shop ID,Item ID,Product Name,Price Min,Price Max,Image URL,Product Link,Commission Rate,Rating Star,Sold Previous 7d,Sold 7d,Period End\n12,34,Đèn,120000,150000,https://down-vn.img.susercontent.com/file/test,https://shopee.vn/product/12/34,10%,4.2,20,40,2026-06-17",
    now,
  );
  const source: Feed = { market: "Shopee", items: rows, at: now, count: 1 };
  const range = { feed: source, items: rows, at: now };
  const [rec] = sourceBrief([source], undefined, [], now);
  const state = schema.parse({
    ...seed(),
    ...sourceAssignment(seed(), rec, now),
  });
  const t = state.tasks[0];
  expect(t.result).toContain("4,2/5");
  expect(() => stockDecision(state, t, range, now, 130000, "")).toThrow(
    "phân loại",
  );
  expect(() => stockDecision(state, t, range, now, 160000, "Đỏ")).toThrow(
    "phân loại",
  );
  const patch = stockDecision(state, t, range, now, 140000, "Đỏ");
  expect(patch.products[0].name).toBe("Đèn · Đỏ");
  expect(patch.products[0].shopeeInfo?.rating).toBe(4.2);
});

test("Bàn giao tạo một chiến dịch, hai việc chờ duyệt và không đăng bài", async () => {
  const start = plannedStart(now);
  expect(new Date(start).getHours()).toBe(19);
  const patch = proposalCampaign(data, task, check, now, p.price, "", start);
  const next = schema.parse(
    JSON.parse(await backupFile({ ...data, ...patch }).text()),
  );
  expect(next.products.length).toBe(data.products.length + 1);
  expect(next.tasks.length).toBe(data.tasks.length + 2);
  expect(next.tasks.slice(0, 2).map((t) => t.agent)).toEqual([3, 4]);
  expect(next.tasks.slice(0, 2).every((t) => t.review === "Chờ duyệt")).toBe(
    true,
  );
  expect(next.tasks[2].review).toBe("Đã duyệt");
  expect(next.drafts).toHaveLength(4);
  const campaign = next.drafts[0].campaign!;
  expect(
    next.tasks.slice(0, 3).every((t) => t.campaignId === campaign.id),
  ).toBe(true);
  expect(
    next.drafts.every(
      (d) =>
        d.campaign?.id === campaign.id &&
        d.campaign.start === start &&
        !d.approved &&
        !d.affiliate &&
        d.code === p.code,
    ),
  ).toBe(true);
  expect(next.posts).toEqual([]);
  expect(next.campaignPlans).toEqual([]);
  expect(next.expenses).toEqual([]);
  for (const i of [0, 3, 4])
    expect(next.agents[i].history[0]).toContain(p.name);
  expect(() =>
    proposalCampaign(next, next.tasks[2], check, now, p.price, "", start),
  ).toThrow();
});

test("Không ghi dở dang khi nhân viên dừng, giờ sai hoặc ưu đãi sắp hết hạn", () => {
  const start = plannedStart(now);
  for (const index of [3, 4]) {
    const state = {
      ...data,
      agents: data.agents.map((a, i) => ({ ...a, active: i !== index })),
    };
    expect(() =>
      proposalCampaign(state, task, check, now, p.price, "", start),
    ).toThrow("tạm dừng");
    expect(
      stockDecision(state, task, check, now, p.price, "").products[0].code,
    ).toBe(p.code);
  }
  expect(() =>
    proposalCampaign(data, task, check, now, p.price, "", now),
  ).toThrow("tương lai");
  const short = {
    ...check,
    items: [{ p, shopee: { max: p.price, ends: start + 3600000 } }],
  };
  expect(() =>
    proposalCampaign(data, task, short, now, p.price, "", start),
  ).toThrow("hết hạn");
  expect(data.tasks[0].review).toBe("Chờ duyệt");
  expect(data.drafts).toHaveLength(0);
});

test("Bàn giao sau khi duyệt đề xuất danh mục", () => {
  const saved = schema.parse({
    ...data,
    ...stockDecision(data, task, check, now, p.price, ""),
  });
  expect(pendingHandoffs(saved)).toHaveLength(1);
  expect(
    resumeCampaign(saved, saved.tasks[0], now, plannedStart(now)).drafts[0]
      .code,
  ).toBe(p.code);
});
