import test from "node:test";
import assert from "node:assert/strict";
import { roomPerformance } from "../lib/room-performance.ts";

const assign = { action:"assign", room:"market", due:"2027-01-01" };
const save = { action:"save", note:"market", at:"2027-01-01T16:59:59Z" };
const late = { ...save, at:"2027-01-01T17:00:00Z" };
const task = { stage:0, history:[assign], id:"a" };
const market = tasks => roomPerformance(tasks,"2027-01-02").find(r => r.room === "market");

test("Tính lần nộp đầu theo giờ Việt Nam và giữ lịch sử qua vòng duyệt", () => {
  const row = market([{stage:4, history:[save,assign,save,late,{action:"reject"},
    assign,late,{action:"approve"}]}]);
  assert.equal(row.submitted,2);
  assert.equal(row.rate,50);
  assert.equal(row.pending,0);
  assert.match(row.advice,/nộp trễ/);
});

test("Giao lại thay hạn, bỏ phiếu đã khép và loại việc tạm dừng khỏi hàng chờ", () => {
  const row = market([{...task,history:[assign,{...assign,due:"2027-01-02"}]},
    {...task,id:"b"}, {...task,paused:true},
    {...task,history:[assign,{action:"reject"},save]}]);
  assert.equal(row.rate,null);
  assert.equal(row.pending,2);
  assert.equal(row.overdue,1);
  assert.equal(row.nextId,"b");
  assert.match(row.advice,/quá hạn/);
});

test("Không gán điểm 0 cho phòng chưa có phiếu", () => {
  const rows = roomPerformance([{...task, history:[assign,late]}],"2027-01-02");
  assert.equal(rows[0].rate,0);
  assert.equal(rows.find(r => r.room === "source").rate,null);
});
