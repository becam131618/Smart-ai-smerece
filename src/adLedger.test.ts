import { expect, test } from "vitest";
import { seed } from "./seed";
import { schema } from "./model";
import { adTemplate, mergeAds, readAds, transaction } from "./adLedger";
import { campaignAlerts, campaignMetrics } from "./campaignMetrics";
import { today, order } from "./business";
const data = {
  ...seed(),
  campaignPlans: [{ id: "1", code: "FB", budget: 100000, product: "X" }],
};
const line = "ADS1,15/04/2025,FB,Quảng cáo,5000";
const file = adTemplate + "\n" + line;
test("Chỉ ghi mục đã chọn và chặn nhập lại sau sao lưu kể cả khi số tiền đổi", () => {
  const rows = readAds(file, data);
  expect(rows[0].warning).toBe("");
  const expenses = mergeAds(file, data, rows);
  const saved = schema.parse(JSON.parse(JSON.stringify({ ...data, expenses })));
  expect(transaction(saved.expenses[0])).toBe("ADS1");
  expect(readAds(file, saved)[0].issue).toContain("Đã có");
  expect(readAds(file + "0", saved)[0].issue).toContain("dữ liệu khác");
  expect(() => mergeAds(file, saved, rows)).toThrow();
  expect(() => mergeAds(file, data, [...rows, ...rows])).toThrow();
  expect(() => mergeAds(file, data, [])).toThrow();
});
test("Bỏ toàn bộ dòng lặp mã, số tiền sai, ngày tương lai và sai mẫu", () => {
  const bad = [
    line,
    line + "0",
    "B,2025-04-15,FB,Chi,-2",
    "C,2025-04-15,FB,Chi,1.000",
    "D,2100-01-01,FB,Chi,500",
    "E,2025-02-29,FB,Chi,100",
  ];
  expect(
    readAds([adTemplate, ...bad].join("\n"), data).every(
      (r) => r.issue && !r.entry,
    ),
  ).toBe(true);
  expect(() => readAds(file.replace("Mã giao dịch", "ID"), data)).toThrow();
});
test("Kiểm tra thủ công khi trùng ngày tiền hoặc mã chiến dịch mới", () => {
  const rows = readAds(
    file + "\n" + line.replace("ADS1", "ADS2").replace("FB", "TT"),
    data,
  );
  expect(rows[0].warning).toContain("Trùng ngày");
  expect(rows[1].warning).toContain("Mã chiến dịch mới");
  const changed = {
    ...data,
    expenses: [
      { id: "manual", amount: 5000, label: "Chi", date: "2025-04-15" },
    ],
  };
  expect(readAds(file, changed)[0].warning).toContain("Trùng ngày");
  expect(() => mergeAds(file, changed, readAds(file, data))).toThrow();
});
test("Không kết luận lỗ nếu chưa đủ đơn, chưa nhận đủ hoặc thiếu chi phí", () => {
  const ledger = {
    ...data,
    expenses: mergeAds(file, data, readAds(file, data)),
  };
  const orders = [1, 2, 3].map((i) =>
    order.parse({
      ref: "A" + i,
      item: "Đèn",
      date: today(),
      customerId: "",
      status: "Hoàn tất",
      kind: "Affiliate",
      paid: true,
      amount: 100000,
      commission: 1000,
      cost: 0,
      campaignCode: "FB",
    }),
  );
  const alerts = (rows: typeof orders) =>
    campaignAlerts(campaignMetrics(rows, [], ledger).campaigns);
  expect(alerts(orders)[0]).toMatchObject({ loss: 2000, confirmed: true });
  expect(alerts([])[0].confirmed).toBe(false);
  expect(alerts(orders.map((o) => ({ ...o, paid: false })))[0].confirmed).toBe(
    false,
  );
  expect(alerts(orders.map((o) => ({ ...o, cost: undefined })))).toEqual([]);
  expect(alerts(orders.map((o) => ({ ...o, commission: 5000 })))).toEqual([]);
});
