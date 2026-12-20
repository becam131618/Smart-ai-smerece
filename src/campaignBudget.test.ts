import { expect, test } from "vitest";
import { schema } from "./model";
import { seed } from "./seed";
import { campaignMetrics } from "./campaignMetrics";
import { knownCampaigns, trackPlan } from "./campaignBudget";
import { finances } from "./finance";
import { planTeam } from "./handoff";
import { startOfferCampaign } from "./campaignStart";
import { order } from "./business";
const p = {
  code: "DEN",
  name: "Đèn",
  category: "Nhà",
  url: "https://shopee.vn/product/12/34",
  price: 120000,
};
const data = seed();
const tracking = { ...data, ...trackPlan(data, p, "id", "A", 10000) };
const charge = {
  id: "1",
  campaignCode: "A",
  amount: 9000,
  label: "Quảng cáo",
  date: "2026-04-30",
};
const orders = ["a", "b", "c"].map((ref) =>
  order.parse({
    ref,
    campaignCode: "A",
    status: "Hoàn tất",
    kind: "Affiliate",
    commission: 10000,
    paid: true,
    cost: 2000,
    amount: 120000,
    date: "2026-04-30",
    customerId: "",
    item: "Đèn",
  }),
);
test("Tách ngân sách và tiền thực chi, trừ quảng cáo một lần và chỉ theo đúng mã", () => {
  const expenses = [
    charge,
    { ...charge, id: "2", campaignCode: undefined, amount: 500 },
    { ...charge, id: "3", campaignCode: "B" },
  ];
  const [a, b] = campaignMetrics(orders, [], {
    ...tracking,
    expenses,
  }).campaigns;
  expect(a).toMatchObject({ ads: 9000, net: 15000, average: 5000, roi: 100 });
  expect(b).toMatchObject({ ads: 9000, net: -9000, average: null, roi: null });
  expect(finances(orders, expenses, "").profit).toBe(5500);
  expect(campaignMetrics(orders, []).campaigns[0]).toMatchObject({
    net: 24000,
    roi: null,
  });
});
test("Tách ngày chi khỏi ngân sách toàn kỳ, ẩn ROI khi thiếu dữ liệu", () => {
  const ledger = {
    ...tracking,
    expenses: [charge, { ...charge, id: "2", date: "2026-03-31" }],
  };
  expect(
    campaignMetrics(orders, [], ledger, "2026-04").campaigns[0],
  ).toMatchObject({ lifetime: 18000, ads: 9000, net: 15000 });
  for (const patch of [{ cost: undefined }, { paid: false }])
    expect(
      campaignMetrics(
        orders.map((o) => ({ ...o, ...patch })),
        [],
        ledger,
      ).campaigns[0].roi,
    ).toBeNull();
  expect(
    campaignMetrics(
      orders.map((o) => ({ ...o, cost: 0 })),
      [],
      tracking,
    ).campaigns[0].roi,
  ).toBeNull();
});
test("Giao việc giữ mã và ngân sách qua sao lưu, dữ liệu cũ không có kế hoạch", async () => {
  const patch = startOfferCampaign(data, await planTeam(p), {
    campaignCode: "FB-01",
    budget: 250000,
    audience: "",
    highlight: "",
  });
  const saved = schema.parse(JSON.parse(JSON.stringify({ ...data, ...patch })));
  expect(saved.campaignPlans[0]).toMatchObject({
    code: "FB-01",
    budget: 250000,
    id: saved.teams[0].tasks[0],
  });
  expect(
    schema.parse({ ...data, campaignPlans: undefined }).campaignPlans,
  ).toEqual([]);
  expect(knownCampaigns({ ...saved, orders, expenses: [charge] })).toEqual([
    "A",
    "FB-01",
  ]);
});
test("Chặn mã cũ, trùng và ngân sách sai", () => {
  for (const existing of [
    tracking,
    { ...data, orders },
    { ...data, expenses: [charge] },
  ])
    expect(() => trackPlan(existing, p, "new", "A", 0)).toThrow(/đã sử dụng/);
  expect(() => trackPlan(data, p, "id", "", -1)).toThrow();
  expect(() => trackPlan(data, p, "id", "ABC", 1.2)).toThrow();
  expect(() => trackPlan(data, data.products[0], "id", "ABC", 100)).toThrow();
});
