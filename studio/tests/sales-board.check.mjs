import test from "node:test";
import assert from "node:assert/strict";
import { salesBoard, vietnamDay } from "../lib/sales-board.ts";

const today = "2027-01-01";
const lead = (alias, status, next) => ({ customers: { alias, status, next } });
const task = { id: "A", stage: 3, version: 5, paused: false, title: "Tai nghe",
  dossier: lead("A", "Quan tâm"), other_leads: [
    lead("B", "Mới", today), { sales: { question: "Mẫu" } },
    lead("C", "Hẹn lại", "2026-12-31"), lead("D", "Đang tư vấn", "2027-02-01"),
    lead("E", "Ngừng liên hệ", today), lead("F"),
  ] };

test("Ưu tiên lịch, giữ đúng vị trí chuyển khách và không đếm kịch bản trống hồ sơ", () => {
  const rows = salesBoard([task, { ...task, stage: 4 }], today);
  assert.deepEqual(rows.map(r => [r.alias, r.group, r.index]), [
    ["C", "Ấm", 2], ["B", "Lạnh", 0], ["D", "Ấm", 3], ["A", "Nóng", -1],
    ["F", "Chưa phân loại", 5], ["E", "Ngừng liên hệ", 4],
  ]);
  assert.match(rows[2].action, /chờ đến ngày hẹn/);
  assert.equal(rows.filter(r => r.priority <= 1).length, 2);
});

test("Không nhắc liên hệ khi tạm dừng hoặc khách từ chối", () => {
  const rows = salesBoard([{ ...task, paused: true }], today);
  assert.ok(rows.every(r => r.priority === 4 && !r.next));
  assert.equal(rows.find(r => r.alias === "E").group, "Ngừng liên hệ");
});

test("Ngày Việt Nam đổi lúc 17 giờ UTC", () => {
  assert.equal(vietnamDay(Date.parse("2026-12-31T16:59:59Z")), "2026-12-31");
  assert.equal(vietnamDay(Date.parse("2026-12-31T17:00:00Z")), today);
});
