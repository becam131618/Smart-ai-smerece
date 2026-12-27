import test from "node:test";
import assert from "node:assert/strict";
import { actuals } from "../lib/ledger.ts";

const debt = { id: "A", kind: "receivable", amount: "500", due: "2026-01-01" };
const payment = { id: "B", kind: "payment", parent: "A", amount: "200" };

test("Thanh toán từng phần thay đổi tiền mặt nhưng không tăng doanh thu", () => {
  const a = actuals([payment, debt], "2026-01-02");
  assert.deepEqual([a.received, a.receivable, a.revenue, a.net], [200n, 300n, 500n, 200n]);
  assert.equal(a.rows[1].overdue, true);
  const b = actuals([debt, payment, { ...payment, id: "C", amount: "300" }], "2026-01-02");
  assert.equal(b.rows[0].overdue, false);
  assert.equal(b.revenue, 500n);
});

test("Không đếm khoản hủy, tiền trả nợ không tăng chi phí", () => {
  const a = actuals([{ ...debt, kind: "payable" }, payment,
    { ...payment, id: "D", void_reason: "Trùng" },
    { id: "E", kind: "expense", amount: "100" }, { id: "F", kind: "income", amount: "400" }], debt.due);
  assert.equal(a.rows[0].overdue, false);
  assert.deepEqual([a.spent, a.payable, a.costs, a.profit, a.net], [300n, 300n, 600n, -200n, 100n]);
  assert.equal(actuals([{ ...debt, void_reason: "Sai" }], debt.due).count, 0);
});
