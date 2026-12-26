import test from "node:test";
import assert from "node:assert/strict";
import { estimate } from "../lib/profit.ts";

const sale = {
  affiliate: false, price: "300000", cost: "200000", rate: "10",
  other: "10000", ads: "150000", orders: "4",
};

test("Tự bán trừ phí mỗi đơn và tổng quảng cáo một lần", () => {
  assert.deepEqual(estimate(sale), {
    amount: 30000n, unit: 60000n, profit: 90000n, breakEven: 3n, beforeAds: 240000n,
  });
  assert.equal(estimate({ ...sale, orders: "2" }).profit, -30000n);
  assert.equal(estimate({ ...sale, ads: "240000" }).breakEven, 4n);
});

test("Tiếp thị liên kết chỉ nhận hoa hồng, hỗ trợ dấu phẩy và làm tròn từng đơn", () => {
  const affiliate = { ...sale, affiliate: true, rate: "12,5" };
  assert.equal(estimate(affiliate).profit, -40000n);
  assert.equal(estimate({ ...affiliate, price: "100" }).amount, 13n);
});

test("Phân biệt hòa vốn và không thể bù chi phí", () => {
  const flat = { ...sale, cost: "260000" };
  assert.equal(estimate(flat).breakEven, null);
  assert.equal(estimate({ ...flat, ads: "0" }).profit, 0n);
  assert.equal(estimate({ ...sale, cost: "300000" }).breakEven, null);
  assert.equal(estimate({ ...sale, ads: "0" }).breakEven, 0n);
});

test("Chặn dữ liệu sai và tính chính xác cả tổng vượt số nguyên an toàn", () => {
  for (const bad of [{ price: "0" }, { orders: "1.5" }, { rate: "100.01" },
    { rate: "" }, { cost: "-1" }, { other: "1e3" }, { ads: "" }])
    assert.equal(estimate({ ...sale, ...bad }), null);
  assert.equal(estimate({ ...sale, price: "999999999999", orders: "999999",
    cost: "0", other: "0", rate: "0", ads: "0" }).profit, 999999999999n * 999999n);
});
