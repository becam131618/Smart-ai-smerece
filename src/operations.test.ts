import { test, expect } from "vitest";
import { seed } from "./seed";
import { alerts, approveResult, reviewInfo } from "./operations";
import { handoff, planTeam, teamState } from "./handoff";
import { schema } from "./model";

test("Duyệt một lần, lưu lịch sử và giữ nội dung chưa xuất bản", async () => {
  const data = seed();
  data.tasks[0].result = "Đã tổng hợp";
  const id = data.tasks[0].id;
  const next = schema.parse({ ...data, ...(await approveResult(data, id)) });
  expect(next.tasks[0]).toMatchObject({
    stage: "Hoàn thành",
    review: "Đã duyệt",
  });
  expect(next.agents[1].history[0]).toContain("Đã tổng hợp");
  expect(next.posts).toEqual([]);
  await expect(approveResult(next, id)).rejects.toThrow();
  await expect(approveResult(data, data.tasks[1].id)).rejects.toThrow();
  data.tasks[0].review = "Từ chối";
  expect(reviewInfo(data, id)).toBeUndefined();
});
test("Duyệt trên trang chủ kiểm tra người nhận và tình trạng kho", async () => {
  const data = seed();
  Object.assign(
    data,
    handoff(data, await planTeam(data.products[0]), { type: "start" }),
  );
  const { latest } = teamState(data, data.teams[0]);
  data.agents[1].active = false;
  await expect(approveResult(data, latest.id)).rejects.toThrow("tạm dừng");
  data.agents[1].active = true;
  const next = schema.parse({
    ...data,
    ...(await approveResult(data, latest.id)),
  });
  expect(teamState(next, next.teams[0]).latest.agent).toBe(1);
  await expect(approveResult(next, latest.id)).rejects.toThrow();
  data.products[0].price++;
  await expect(approveResult(data, latest.id)).rejects.toThrow("đã đổi");
});
test("Cảnh báo mở đúng đơn và tôn trọng trạng thái nhân viên phân tích", () => {
  const data = seed();
  expect(alerts(data, Date.now())).toEqual([]);
  const order = {
    ref: "ABC",
    amount: 50000,
    commission: 0,
    item: "Đèn",
    status: "Hoàn tất" as const,
    date: "2025-09-01",
    customerId: "",
  };
  data.orders = [order, { ...order, ref: "X", kind: "Affiliate" }];
  expect(alerts(data, Date.now()).map((a) => a.target)).toEqual([
    "order:ABC",
    "order:X",
    "decision:Đối chiếu kho",
  ]);
  data.agents[6].active = false;
  data.orders[1].cost = 0;
  expect(alerts(data, Date.now()).map((a) => a.target)).toEqual(["order:ABC"]);
});
