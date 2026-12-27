import test from "node:test";
import assert from "node:assert/strict";
import { marketingDraft } from "../lib/marketing.ts";
import { parseSheet } from "../lib/rooms.ts";

const source = {
  name: "Tai nghe", code: "TK-3", supplier: "Nhà bán",
  link: "https://tiki.vn/test-p3.html", price: "300000",
};
const analysis = {
  audience: "Khách mua lần đầu", strengths: "Có lượt bán", weaknesses: "Thiếu phản hồi",
  risk: "Kiểm tra đổi trả", approach: "Thử nội dung so sánh",
};
const plan = { price: "300000", cost: "180000", rate: "10", ads: "50000",
  orders: "4", other: "10000", affiliate: false };
const task = {
  stage: 2, paused: false, dossier: { source, analysis },
  discovery: { market: "Tiki", items: [{ ...source, code: "TK-1" }, source] },
  plans: { "Tiki:TK-3": plan, "Tiki:TK-1": { ...plan, ads: "99999" } },
};

test("Chỉ lập chiến lược từ phiếu đã qua duyệt sản phẩm và đang hoạt động", () => {
  for (const change of [{ stage: 1 }, { stage: 3 }, { paused: true }, { dossier: { source } }])
    assert.equal(marketingDraft({ ...task, ...change }, "strategy"), null);
  const { fields, notes } = marketingDraft(task, "strategy");
  assert.equal(fields.ads, "50000");
  assert.equal(fields.audience, analysis.audience);
  assert.equal(fields.approach, analysis.approach);
  assert.match(fields.goal, /4 đơn/);
  assert.ok(notes.includes(analysis.risk));
  assert.equal(fields.channel, undefined);
});

test("Không gán nhầm ngân sách, giữ mức 0 và cảnh báo lỗ", () => {
  const other = { ...task, discovery: { ...task.discovery, market: "Lazada" } };
  assert.equal(marketingDraft(other, "strategy").fields.ads, undefined);
  const loss = { ...task, plans: { "Tiki:TK-3": { ...plan, ads: "0", cost: "350000" } } };
  const draft = marketingDraft(loss, "strategy");
  assert.equal(draft.fields.ads, "0");
  assert.match(draft.notes.join(" "), /chưa có lãi/);
});

test("Tách kênh và mục tiêu chiến dịch khỏi ngân sách tài chính", () => {
  const strategy = { goal: "Đo phản hồi", ads: "0", channel: "Website" };
  const saved = { ...task, dossier: { ...task.dossier, strategy,
    finance: { ads: "1000" }, campaign: { channel: "TikTok" } } };
  const draft = marketingDraft(saved, "campaign");
  assert.equal(draft.fields.goal, strategy.goal);
  assert.equal(draft.fields.channel, "Website");
  assert.equal(draft.fields.start, undefined);
  assert.equal(draft.fields.ads, undefined);
  assert.match(draft.notes.join(" "), /khác dự toán/);
  assert.deepEqual(marketingDraft(saved, "finance").fields, { ads: "0" });
});

test("Phiếu cũ vẫn hợp lệ, từ chối kênh không hỗ trợ và ngân sách âm", () => {
  const old = { audience: "Khách", promise: "Đổi trả", goal: "Đo lượt nhấp" };
  const form = new FormData();
  for (const [name, value] of Object.entries(old)) form.set(name, value);
  assert.deepEqual(parseSheet("strategy", form), old);
  form.set("channel", "Invalid");
  assert.throws(() => parseSheet("strategy", form));
  form.set("channel", "Zalo");
  form.set("ads", "-10");
  assert.throws(() => parseSheet("strategy", form));
});
