import test from "node:test";
import assert from "node:assert/strict";
import { forecast, fixedBudget } from "../lib/finance.ts";
import { parseSheet } from "../lib/rooms.ts";

const fixed = { ads: "10000", production: "5000", other: "0" };
const sale = { ...fixed, mode: "Bán trực tiếp", price: "320000", cost: "200000",
  quantity: "2", variable: "4000", rate: "5", opening: "100000",
  payDay: "2027-01-01", receiveDay: "2027-01-10" };
function parse(values) {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return parseSheet("finance", form);
}

test("Giữ phiếu cũ và không cộng số dư hoặc sản lượng vào chi phí cố định", () => {
  assert.deepEqual(parse(fixed), fixed);
  assert.equal(forecast(fixed), null);
  assert.equal(fixedBudget(parse(sale)), 15000n);
  assert.throws(() => parse({ ...fixed, mode: sale.mode }));
  for (const bad of [{ rate: "101" }, { quantity: "-2" }, { payDay: "2027-02-29" }, { price: "0" }])
    assert.throws(() => parse({ ...sale, ...bad }));
});

test("Có lãi vẫn thiếu vốn khi chi trước thu, kể cả trùng ngày", () => {
  const p = forecast(parse(sale));
  assert.equal(p.profit, 185000n);
  assert.equal(p.breakEven, 1n);
  assert.equal(p.balance, 285000n);
  assert.equal(p.shortfall, 355000n);
  assert.equal(forecast({ ...sale, payDay: sale.receiveDay }).shortfall, 355000n);
  assert.equal(forecast({ ...sale, payDay: "2027-01-11" }).shortfall, 0n);
});

test("Hoa hồng là doanh thu liên kết, làm tròn điểm hòa vốn lên", () => {
  const values = parse({ ...sale, mode: "Tiếp thị liên kết", rate: "2,5" });
  assert.equal(values.cost, undefined);
  const p = forecast(values);
  assert.equal(p.revenue, 16000n);
  assert.equal(p.breakEven, 4n);
  assert.equal(p.profit, -7000n);
});

test("Không bán được, lãi góp âm, và số tiền lớn hơn giới hạn số nguyên an toàn", () => {
  const p = forecast({ ...sale, quantity: "0", cost: "400000" });
  assert.equal(p.profit, -15000n);
  assert.equal(p.breakEven, null);
  assert.equal(forecast({ ...sale, price: "999999999999", quantity: "999999" }).revenue, 999999999999n * 999999n);
});
