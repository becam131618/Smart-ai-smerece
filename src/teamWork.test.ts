import { productFlow } from "./productFlow";
import { expect, test } from "vitest";
import { handoff, planTeam, stopTeam } from "./handoff";
import { seed } from "./seed";
import { schema, type Data } from "./model";
import { interestOf } from "./consulting";
import { plan, simulate } from "./schedule";
import { compose } from "./content";
import { teamWork, salesBrief, replaceMissing } from "./teamWork";

const now = new Date(2026, 3, 24, 10).getTime();
const customer = {
  id: "one",
  name: "Khách riêng",
  interest: "SP001",
  phase: "Đang tư vấn" as const,
  contact: "Thông tin riêng",
  need: "Học",
  follow: "2026-04-24",
  notes: [],
};
const work = (d: Data) => teamWork(d, d.teams[0], now)!;
async function prepare(steps = 7) {
  const data = seed();
  const campaign = await planTeam(data.products[0]);
  function act(action: Parameters<typeof handoff>[2]) {
    Object.assign(data, handoff(data, campaign, action));
  }
  act({ type: "start" });
  function approve() {
    act({ type: "approve", id: data.tasks[0].id });
  }
  for (let i = 0; i < steps; i++) approve();
  return { data, approve, act };
}

test("Theo đúng hai bài của đội, kiểm tra lịch và tư vấn sau khi duyệt", async () => {
  const { data } = await prepare();
  const [fb, tk] = data.drafts;
  const unrelated = {
    ...compose(data.products[0], "Bài Facebook", "", ""),
    approved: true,
  };
  data.drafts.unshift(unrelated);
  data.posts = plan(data, unrelated, ["Facebook"], now - 60000).map((p) => ({
    ...p,
    approved: true,
  }));
  expect(work(data).next).toMatchObject({ type: "draft", id: fb.id });
  fb.approved = true;
  expect(work(data).next?.id).toBe(tk.id);
  tk.approved = true;
  expect(work(data).next).toMatchObject({ type: "plan", id: fb.id });
  data.posts = plan(data, fb, ["Facebook"], now + 60000);
  expect(work(data).next).toMatchObject({ type: "post", id: data.posts[0].id });
  data.posts[0].approved = true;
  expect(work(data).next).toMatchObject({ type: "plan", id: tk.id });
  data.posts = plan(data, tk, ["TikTok"], now + 60000);
  data.posts[0].approved = true;
  expect(work(data).next).toMatchObject({ type: "chat", id: fb.id });
  expect(work(data).planned).toHaveLength(2);
  data.drafts[1] = { ...fb, body: "Nội dung mới", approved: false };
  expect(work(data).next).toMatchObject({ type: "draft", id: fb.id });
  data.drafts[1].approved = true;
  expect(work(data).next?.label).toBe("Kiểm tra lịch cũ");
  expect(work(data).planned).toHaveLength(1);
});

test("Chỉ chạy bài đến hạn được chọn, giữ nguyên lịch khác", async () => {
  const { data } = await prepare();
  for (const d of data.drafts) {
    d.approved = true;
    data.posts = plan(
      data,
      d,
      [d.format === "Bài Facebook" ? "Facebook" : "TikTok"],
      d.format === "Bài Facebook" ? now - 60_000 : now,
    );
    data.posts[0].approved = true;
  }
  const id = work(data).next!.id;
  const [other, selected] = data.posts;
  expect(selected.id).toBe(id);
  data.posts = simulate(data, now, "Thủ công", id);
  expect(data.posts[1].completed).toBe(now);
  expect(data.posts[0]).toBe(other);
  expect(work(data).next?.id).toBe(other.id);
  expect(data.orders).toEqual([]);
});

test("Ưu tiên hẹn cũ nhất, bỏ qua khách đã dừng và mã gần giống", async () => {
  const { data } = await prepare();
  data.customers = [
    customer,
    {
      ...customer,
      id: "old",
      interest: interestOf(data.products[0]),
      follow: "2026-01-01",
    },
    { ...customer, id: "stop", phase: "Ngừng chăm sóc", follow: "2025-01-01" },
    { ...customer, id: "other", interest: "SP0010" },
    { ...customer, id: "late", follow: "2026-04-25" },
    { ...customer, id: "renamed", interest: "SP001 · Tên cũ" },
  ];
  expect(work(data).clients.map((c) => c.id)).toEqual(["old", "one", "late"]);
  expect(work(data).appointments).toHaveLength(2);
  expect(work(data).next).toMatchObject({ type: "care", id: "old" });
  data.products[0].price++;
  expect(work(data)).toBeUndefined();
});

test("Dùng đúng lời chào đã sửa và duyệt, không sao chép danh tính vào kết quả", async () => {
  const { data, approve, act } = await prepare(3);
  const article = data.drafts[0];
  article.approved = true;
  data.customers = [customer];
  approve();
  expect(data.tasks[0].result).toContain("1/2 bài");
  approve();
  const id = data.tasks[0].id;
  act({ type: "reject", id, text: "Hỏi rõ mục đích" });
  act({ type: "revise", id, text: "Bạn học ở nhà hay thư viện?" });
  expect(salesBrief(data, article.id)).toBeUndefined();
  approve();
  expect(salesBrief(data, article.id)?.text).toBe(
    "Bạn học ở nhà hay thư viện?",
  );
  expect(data.tasks[0].result).toContain("1 hồ sơ quan tâm");
  expect(JSON.stringify(data.agents)).not.toContain("riêng");
  article.approved = false;
  expect(salesBrief(data, article.id)).toBeUndefined();
  article.approved = true;
  data.products[0].seller = "Nhà bán mới";
  expect(salesBrief(data, article.id)).toBeUndefined();
  delete data.products[0].seller;
  Object.assign(data, stopTeam(data, data.teams[0]));
  expect(salesBrief(data, article.id)).toBeUndefined();
});

test("Tạo lại đúng định dạng bị xóa, giữ nguyên bản còn lại và yêu cầu duyệt riêng", async () => {
  const { data } = await prepare();
  const team = data.teams[0];
  const [fb, tk] = data.drafts;
  expect(() => replaceMissing(data, team, fb.id)).toThrow();
  fb.approved = true;
  data.drafts = [fb];
  expect(work(data).next).toMatchObject({ type: "replace", id: tk.id });
  data.agents[3].active = false;
  expect(() => replaceMissing(data, team, tk.id)).toThrow();
  data.agents[3].active = true;
  const restored = schema.parse({
    ...data,
    ...replaceMissing(data, team, tk.id),
  });
  expect(restored.drafts[0]).toMatchObject({
    approved: false,
    format: tk.format,
  });
  expect(restored.drafts[0].id).not.toBe(tk.id);
  expect(restored.drafts[1]).toEqual(fb);
  expect(work(restored).next).toMatchObject({
    type: "draft",
    id: restored.drafts[0].id,
  });
  expect(restored.posts).toEqual([]);
});

test("Nối đúng bài, lịch và khách đến hẹn sau khi duyệt đủ vai trò", async () => {
  const { data, approve } = await prepare(6);
  const flow = () => productFlow(data, data.teams[0], now);
  expect(flow().destination).toMatchObject({ page: 1, code: "SP001" });
  approve();
  const [fb, tiktok] = work(data).slots;
  expect(flow().destination).toEqual({ page: 4, id: fb.id });
  fb.draft!.approved = true;
  expect(flow().destination.id).toBe(tiktok.id);
  tiktok.draft!.approved = true;
  expect(flow().destination.page).toBe(1);
  data.posts = plan(data, fb.draft!, ["Facebook"], now + 60000);
  expect(flow().destination).toMatchObject({ page: 6, id: data.posts[0].id });
  data.customers = [customer];
  expect(flow().destination).toMatchObject({ page: 7, code: customer.id });
  data.products[0].price++;
  expect(flow().destination.page).toBe(1);
  expect(flow().work).toBeUndefined();
});
