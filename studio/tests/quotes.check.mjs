import test from "node:test";
import assert from "node:assert/strict";
import { projection, quoteRows } from "../lib/quotes.ts";

const input = { affiliate: false, orders: "2", price: "320000", cost: "200000", rate: "5", other: "10000", ads: "8000" };

test("Doanh thu trực tiếp, phí và chi phí phân bổ đúng cho cả đơn", () => {
  assert.deepEqual(projection(input), { gross: 640000n, revenue: 640000n, costs: 460000n, profit: 180000n });
  assert.equal(projection({ ...input, orders: "0" }), null);
  assert.equal(projection({ ...input, rate: "101" }), null);
});

test("Liên kết chỉ tính hoa hồng và giữ khoản lỗ", () => {
  const result = projection({ ...input, affiliate: true, rate: "2,5" });
  assert.deepEqual(result, { gross: 640000n, revenue: 16000n, costs: 28000n, profit: -12000n });
});

test("Không duyệt khi bí danh thay đổi hoặc khách ngừng liên hệ", () => {
  const quotes = [{ alias: "A", at: "2026-12-10" }];
  const rows = quoteRows({ dossier: { customers: { alias: "B" } }, quotes,
    other_leads: [{ customers: { alias: "A", status: "Ngừng liên hệ" }, quotes }, { customers: { alias: "A" }, quotes }] });
  assert.deepEqual(rows.map(r => [r.lead, r.canApprove]), [[-1, false], [0, false], [1, true]]);
});
