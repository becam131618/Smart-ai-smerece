import test from "node:test";
import assert from "node:assert/strict";
import { boardData, boardWeek } from "../lib/marketing-board.ts";

const campaign = { name: "A", channel: "TikTok", start: "2026-12-28", end: "2027-01-10" };
const item = { campaign, date: campaign.start, draft: { headline: "A" }, status: "pending", number: 1 };
const task = { id: "a", title: "A", paused: false, dossier: { campaign } };
const post = (day, time, status = "scheduled") => ({
  ...item, status: "approved", publication: { day, time, status },
});

test("Tuần Việt Nam qua năm mới, quá hạn sau phút đăng, bỏ lịch hủy", () => {
  const data = boardData([{ ...task, library: [
    post("2027-01-03", "23:59"), post("2027-01-04", "00:00"),
    post("2027-01-02", "12:30", "done"), post("2027-01-02", "06:30", "cancelled"),
  ] }]);
  const now = Date.parse("2027-01-03T17:00:20Z");
  const current = boardWeek(data, now, "");
  assert.equal(current.start, "2027-01-04");
  assert.equal(current.week.length, 1);
  assert.equal(current.overdue.length, 1);
  assert.equal(boardWeek(data, now + 60000, "").overdue.length, 2);
  const previous = boardWeek(data, now, current.previous);
  assert.equal(previous.start, "2026-12-28");
  assert.equal(previous.week.length, 2);
  assert.equal(data[0].done, 1);
});

test("Chỉ tính bản mới nhất chờ duyệt, giữ lịch cũ riêng và tách nhiệm vụ", () => {
  const old = { ...post("2027-01-01", "10:30"), campaign: { ...campaign, name: "B" } };
  const data = boardData([{ ...task, library: [item, { ...item, status: "revise" }, old] },
    { ...task, id: "b", library: [item, { ...item, number: 2 }] }]);
  assert.equal(data[0].scheduled.length, 0);
  assert.equal(data[1].previous, true);
  const board = boardWeek(data, Date.parse("2027-01-01T00:00Z"), "");
  assert.deepEqual(board.pending.map(p => [p.index, p.version]), [[2, 2]]);
});
