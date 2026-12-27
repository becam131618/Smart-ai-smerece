import test from "node:test";
import assert from "node:assert/strict";
import { businessReport, conversion } from "../lib/business.ts";

const inputs = { affiliate: false, price: "100", cost: "50", ads: "5", other: "2", rate: "10", orders: "2" };
const approved = { inputs, status: "approved" };
const customer = { alias: "A" };
const source = { name: "Tai nghe", link: "https://example.org/1", code: "A", supplier: "S" };
const task = { id: "1", title: "Thử", stage: 3, dossier: { customers: customer, source },
  quotes: [approved, approved, { status: "returned" }], other_leads: [
    { customers: customer, quotes: [{ status: "pending" }] }, { sales: {} },
  ] };

test("Mỗi hồ sơ chuyển đổi một lần, chỉ cộng đơn đã duyệt", () => {
  const { totals } = businessReport([task]);
  assert.equal(conversion(totals), "50%");
  assert.deepEqual(totals, { customers: 2, converted: 1, approved: 2, returned: 1, pending: 1,
    units: 4n, revenue: 400n, costs: 258n, profit: 142n, invalid: 0 });
});

test("Gộp nguồn khớp, giữ nhà bán khác và tính tỷ lệ từ tổng số hồ sơ", () => {
  const affiliate = { ...task, stage: 4, id: "2", other_leads: [],
    quotes: [{ status: "approved", inputs: { ...inputs, affiliate: true } }] };
  const paused = { ...task, id: "3", paused: true, quotes: [], other_leads: [],
    dossier: { source: { ...source, supplier: "Khác" } } };
  const { totals, products } = businessReport([task, affiliate, paused, { ...task, stage: 2 }]);
  assert.equal(products.length, 2);
  assert.equal(products[0].tasks.length, 2);
  assert.equal(products[0].totals.revenue, 420n);
  assert.equal(totals.profit, 153n);
  assert.equal(conversion(totals), "66,67%");
  assert.equal(conversion(products[1].totals), "—");
});

test("Không gộp nguồn thiếu liên kết, giữ giá trị lớn và khoản lỗ", () => {
  const a = { ...task, dossier: { customers: customer }, other_leads: [],
    quotes: [{ ...approved, inputs: { ...inputs, orders: "999999", price: "999999999999" } }] };
  const b = { ...a, id: "B", quotes: [{ ...approved, inputs: { ...inputs, cost: "200" } }] };
  const { products } = businessReport([a, b]);
  assert.equal(products.length, 2);
  assert.equal(products[0].totals.revenue, 999999n * 999999999999n);
  assert.ok(products[1].totals.profit < 0n);
});
