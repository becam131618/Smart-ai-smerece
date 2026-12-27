import test from "node:test";
import assert from "node:assert/strict";
import { analysisFacts, analyzeLocal } from "../lib/product-analysis.ts";

const source = {
  code: "TK-37", name: "Tai nghe", supplier: "Shop", price: "300000",
  link: "https://tiki.vn/test-p37.html", image: "https://salt.tikicdn.com/test.png",
};
const plan = { price: "300000", affiliate: false, rate: "10", cost: "200000",
  other: "10000", orders: "4", ads: "150000" };
const task = {
  dossier: { source, customers: { alias: "private-contact" } },
  discovery: { market: "Tiki", items: [
    { ...source, code: "TK-38", sold: 999 },
    { ...source, sold: 23, rating: 4.5 },
  ] },
  plans: { "Tiki:TK-37": plan },
  history: [{ action: "tiki", code: "TK-37", stock: "available", note: "private-note" }],
};
const facts = analysisFacts(task);
const insight = { demand: "Cần xem nhu cầu.", supplier: "Kiểm tra phản hồi.",
  risk: "Có thể phát sinh phí.", next: "Hỏi nhà bán." };

test("Phân tích đúng sản phẩm được chọn và giảm đơn với cùng quảng cáo", () => {
  assert.equal(facts.sold, 23);
  assert.equal(facts.stock, "Còn hàng");
  assert.equal(facts.scenario.profitVND, "90000");
  assert.equal(facts.scenario.reducedOrders, "3");
  assert.equal(facts.scenario.reducedProfitVND, "30000");
});

test("Không ghép sai dữ liệu khi nguồn thủ công hoặc đã thay đổi", () => {
  assert.equal(analysisFacts({ ...task, dossier: {} }), null);
  for (const change of [{ code: undefined }, { name: "Khác" }, { price: "100" }]) {
    const manual = analysisFacts({ ...task, dossier: { source: { ...source, ...change } } });
    assert.equal(manual.scenario, null);
    assert.equal(manual.sold, null);
    assert.equal(manual.stock, "Chưa kiểm tra");
  }
});

test("AI chỉ nhận dữ liệu chọn lọc qua dịch vụ cục bộ", async () => {
  const result = await analyzeLocal(facts, "local-test", async (url, opts) => {
    assert.equal(url, "http://127.0.0.1:11434/api/generate");
    assert.equal(opts.redirect, "error");
    assert.doesNotMatch(opts.body, /private-|https:|200000/);
    assert.equal(JSON.parse(JSON.parse(opts.body).prompt).sold, 23);
    return Response.json({ done: true, response: JSON.stringify(insight) });
  });
  assert.deepEqual(result, insight);
});

test("Chặn mô hình cloud, kết quả thiếu trường, thêm số liệu, URL hoặc chưa hoàn tất", async () => {
  await assert.rejects(analyzeLocal(facts, "model:cloud", assert.fail), /model/);
  for (const result of [{}, { ...insight, risk: "Lãi 90%" }, { ...insight, next: "https://example.org" },
    { ...insight, approve: true }]) {
    await assert.rejects(analyzeLocal(facts, "local", async () =>
      Response.json({ done: true, response: JSON.stringify(result) })));
  }
  await assert.rejects(analyzeLocal(facts, "local", async () =>
    Response.json({ done: false, response: JSON.stringify(insight) })));
});

import { productBrief } from "../lib/brief.ts";
import { parseSheet } from "../lib/rooms.ts";

test("Báo cáo dùng nhóm khách hàng trong phiếu và tách dữ liệu khỏi gợi ý AI", () => {
  const brief = productBrief(facts, "Nhân viên văn phòng", { ...insight, audience: "Giả thuyết khác" });
  assert.match(brief[0].text, /Nhân viên văn phòng/);
  assert.equal(brief[0].suggestion, "Giả thuyết khác");
  assert.match(brief[1].text, /23 lượt bán/);
  assert.match(brief[2].text, /số người đánh giá/);
  assert.match(brief[3].text, /quy mô nhỏ/);
  const manual = productBrief(analysisFacts({ ...task, discovery: null }));
  assert.match(manual[0].text, /Giả thuyết/);
  assert.match(manual[1].text, /Chưa đủ/);
  assert.match(manual[3].text, /Khảo sát/);
});

test("Chiến lược bám theo lợi nhuận, mức giảm đơn và hình thức kinh doanh", () => {
  const approach = (change) => productBrief({
    ...facts, scenario: { ...facts.scenario, ...change },
  })[3].text;
  assert.match(approach({ profitVND: "-1" }), /Tạm hoãn/);
  assert.match(approach({ reducedProfitVND: "0" }), /tự nhiên/);
  assert.match(approach({ mode: "Tiếp thị liên kết" }), /hoa hồng/);
});

test("Phiếu phân tích cũ không cần trường mới và giới hạn 800 ký tự mỗi mục", () => {
  const form = new FormData();
  const old = { demand: "3", quality: "4", fit: "5", risk: "Kiểm tra" };
  for (const [key, value] of Object.entries(old)) form.set(key, value);
  assert.deepEqual(parseSheet("analysis", form), old);
  form.set("approach", "Thử bán");
  assert.equal(parseSheet("analysis", form).approach, "Thử bán");
  form.set("audience", "a".repeat(801));
  assert.throws(() => parseSheet("analysis", form));
});

test("Kiểm tra trường bổ sung từ AI như các nhận xét ban đầu", async () => {
  await assert.rejects(analyzeLocal(facts, "local", async () => Response.json({
    done: true, response: JSON.stringify({ ...insight, approach: "https://example.org" }),
  })));
});
