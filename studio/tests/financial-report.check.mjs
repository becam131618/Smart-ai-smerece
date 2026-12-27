import test from "node:test";
import assert from "node:assert/strict";
import { periodBounds, financialReport } from "../lib/financial-report.ts";

test("Tuần qua năm, tháng nhuận và kỳ hiện tại", () => {
  const today = "2027-01-06";
  assert.deepEqual(periodBounds("2027-01-01", "week", today), { start: "2026-12-28", end: "2027-01-03" });
  assert.deepEqual(periodBounds("2024-02-14", "month", today), { start: "2024-02-01", end: "2024-02-29" });
  assert.deepEqual(periodBounds(today, "month", today), { start: "2027-01-01", end: today });
  assert.deepEqual(periodBounds(today, "day", today), { start: today, end: today });
});

test("Trả nợ khác kỳ không cộng lại doanh thu hay chi phí, giữ nợ tại ngày chốt", () => {
  const rows = [
    { kind: "payment", parent: "A", day: "2027-01-04", amount: "300" },
    { kind: "payment", parent: "A", day: "2027-01-02", amount: "200" },
    { id: "A", kind: "receivable", day: "2026-12-30", due: "2027-01-02", amount: "500" },
    { id: "B", kind: "payable", day: "2026-12-31", due: "2027-01-01", amount: "100" },
    { kind: "payment", parent: "B", day: "2027-01-01", amount: "50" },
  ];
  const dec = financialReport(rows, "2026-12-01", "2026-12-31");
  assert.deepEqual([dec.profit, dec.net, dec.receivable, dec.payable], [400n, 0n, 500n, 100n]);
  const jan = financialReport(rows, "2027-01-01", "2027-01-02");
  assert.deepEqual([jan.net, jan.profit, jan.receivable, jan.overdueIn, jan.overdueOut], [150n, 0n, 300n, 0n, 50n]);
  const next = financialReport(rows, "2027-01-03", "2027-01-03");
  assert.equal(next.count, 0);
  assert.equal(next.overdueIn, 300n);
  assert.equal(financialReport(rows, "2027-01-04", "2027-01-04").receivable, 0n);
});

test("Tính mức thiếu lớn nhất cuối ngày dù cả kỳ có lãi", () => {
  const report = financialReport([
    { kind: "income", day: "2027-01-03", amount: "500" },
    { kind: "expense", day: "2027-01-01", amount: "300" },
    { kind: "income", day: "2027-01-01", amount: "100" },
    { kind: "expense", day: "2027-01-02", amount: "50" },
  ], "2027-01-01", "2027-01-03");
  assert.equal(report.required, 250n);
  assert.equal(report.lowestDay, "2027-01-02");
  assert.equal(report.net, 250n);
  assert.deepEqual(report.daily.map(r => r.net), [-200n, -250n, 250n]);
});
