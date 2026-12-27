import test from "node:test";
import assert from "node:assert/strict";
import { comparisonRows, sortedRows, directorReport } from "../lib/comparison.ts";

const item = { code: "TK-1", price: "100000", sold: 1000, rating: 5 };
const plan = {
  affiliate: false, cost: "80000", rate: "0", price: item.price,
  orders: "10", ads: "0", other: "0",
};
const history = [{ code: item.code, action: "tiki", stock: "available" }];
function evaluate(product = item, scenario = plan, checks = history) {
  return comparisonRows({ market: "Tiki", items: [product] }, checks,
    { "Tiki:TK-1": scenario })[0].opportunity;
}

test("Thang điểm tối đa và giải thích đủ năm tiêu chí", () => {
  assert.equal(evaluate().score, 100);
  assert.equal(evaluate().reasons.length, 5);
  assert.equal(evaluate(item, { ...plan, cost: "0" }).score, 100);
  assert.equal(evaluate({ ...item, sold: null, rating: null }, plan, []).score, 50);
  assert.equal(evaluate(item, { ...plan, orders: "100" }).score, 100);
});

test("Không cho điểm khi hết hàng, hòa vốn hoặc lỗ", () => {
  const checks = [...history, { ...history[0], stock: "sold" }, { ...history[0], stock: "unknown" }];
  assert.equal(evaluate(item, plan, checks).score, 0);
  assert.equal(evaluate(item, { ...plan, ads: "200000" }).score, 0);
  assert.match(evaluate(item, { ...plan, ads: "200001" }).reasons[0], /lỗ/);
});

test("Giá khác báo cáo và giảm đơn đến mức hòa vốn làm mất điểm an toàn", () => {
  assert.equal(evaluate({ ...item, price: "90000" }).score, 95);
  const result = evaluate(item, { ...plan, ads: "160000" });
  assert.equal(result.score, 63);
  assert.match(result.reasons[4], /Không còn lãi.*8 đơn/);
});

test("Sắp điểm giảm dần, giữ 0 khác chưa có phương án", () => {
  const rows = comparisonRows({ market: "Tiki", items: [item, { ...item, code: "TK-2" },
    { ...item, code: "TK-3" }] }, [], {
    "Tiki:TK-2": { ...plan, ads: "300000" },
    "Tiki:TK-3": { ...plan, affiliate: true, rate: "20" },
  });
  assert.deepEqual(sortedRows(rows, "score").map(r => r.opportunity.score), [90, 0, null]);
  assert.equal(rows[0].opportunity.score, null);
});

test("Báo cáo loại hàng hết, phương án lỗ và sản phẩm thiếu dữ liệu", () => {
  const items = [item, { ...item, code: "TK-2" }, { ...item, code: "TK-3" }];
  const rows = comparisonRows({ market: "Tiki", items }, [{ ...history[0], stock: "sold" }], {
    "Tiki:TK-1": plan,
    "Tiki:TK-2": { ...plan, ads: "300000" },
  });
  const report = directorReport(rows);
  assert.equal(report.product, undefined);
  assert.equal(report.eligible, 0);
  assert.equal(report.missing, 1);
  assert.equal(report.warnings.length, 3);
});

test("Giám đốc ưu tiên điểm cao nhất, giữ thứ tự khi bằng điểm và tôn trọng mã đã trình", () => {
  const items = [{ ...item, sold: 0 }, { ...item, code: "TK-2" }, { ...item, code: "TK-3" }];
  const rows = comparisonRows({ market: "Tiki", items }, [], {
    "Tiki:TK-1": plan, "Tiki:TK-2": plan, "Tiki:TK-3": plan,
  });
  const report = directorReport(rows);
  assert.equal(report.product.code, "TK-2");
  assert.equal(report.product.profit, 200000n);
  assert.match(report.warnings[0], /tồn kho/);
  assert.equal(directorReport(rows, "TK-1").product.code, "TK-1");
  assert.equal(directorReport(rows, "TK-99").product, undefined);
});

test("Báo cáo loại mã và liên kết đã bị từ chối trong cùng nhiệm vụ", () => {
  const items = [item, { ...item, code: "TK-2", link: "https://tiki.vn/x-p2.html" },
    { ...item, code: "TK-3", sold: 1 }];
  const rows = comparisonRows({ market: "Tiki", items }, [
    { action: "reject", source: { code: item.code } },
    { action: "reject", source: { link: items[1].link } },
  ], { "Tiki:TK-1": plan, "Tiki:TK-2": plan, "Tiki:TK-3": plan });
  assert.equal(directorReport(rows).product.code, "TK-3");
});
