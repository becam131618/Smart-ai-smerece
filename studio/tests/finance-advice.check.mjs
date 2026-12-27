import test from "node:test";
import assert from "node:assert/strict";
import { compareCosts, costSpike, financeAdvice } from "../lib/finance-advice.ts";
import { financialReport } from "../lib/financial-report.ts";

const start = "2027-01-01", end = "2027-01-03";
const entry = (kind, amount, day = start, task = "A") => ({ kind, amount, day, task });
const analyze = (rows, opening = null) => financeAdvice(financialReport(rows, start, end), end, opening);

test("So sánh cùng số ngày qua năm mới và không tính lại thanh toán", () => {
  const rows = [entry("expense", "999", "2026-12-28"), entry("payable", "100", "2026-12-29"),
    entry("payment", "100"), entry("expense", "130", end), entry("expense", "50", start, "B"),
    entry("expense", "1000", "2027-01-04")];
  const c = compareCosts(rows, start, end);
  assert.deepEqual([c.from, c.to, c.before], ["2026-12-29", "2026-12-31", 100n]);
  assert.deepEqual(c.increases.map(r => [r.task, r.change]), [["B", 50n], ["A", 30n]]);
  assert.equal(costSpike(130n, 100n, 30), true);
  assert.equal(costSpike(129n, 100n, 30), false);
  assert.equal(costSpike(100n, 0n, 30), false);
});

test("Phân biệt lỗ, biên thấp, có lãi và thiếu dữ liệu", () => {
  assert.equal(analyze([]).risk, null);
  assert.equal(analyze([entry("expense", "1")]).risk, "loss");
  assert.equal(analyze([entry("income", "100"), entry("expense", "90")]).risk, "thin");
  assert.equal(analyze([entry("income", "100"), entry("expense", "89")]).risk, null);
});

test("Chỉ dự phòng số dư nợ còn lại trong 7 ngày, chưa bù trừ tiền chưa thu", () => {
  const rows = [
    { ...entry("payable", "80"), id: "1", due: "2027-01-02" },
    { ...entry("payment", "30"), parent: "1" },
    { ...entry("payable", "100"), id: "2", due: "2027-01-10" },
    { ...entry("payable", "200"), id: "3", due: "2027-01-11" },
    { ...entry("receivable", "900"), id: "4", due: "2027-01-04" },
    { ...entry("payment", "50", "2027-01-05"), parent: "1" },
  ];
  const a = analyze(rows, 80n);
  assert.deepEqual([a.due, a.collect, a.gap, a.firstGap], [150n, 900n, 100n, "2027-01-10"]);
  assert.equal(analyze(rows, 0n).firstGap, end);
  assert.equal(analyze(rows).gap, null);
  assert.equal(analyze(rows, 180n).gap, 0n);
});
