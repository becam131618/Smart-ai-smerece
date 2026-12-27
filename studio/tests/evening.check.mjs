import test from "node:test";
import assert from "node:assert/strict";
import { eveningReport } from "../lib/evening.ts";

const today = "2027-12-31";
const job = { action:"assign", room:"market", due:today };
const save = { action:"save", note:"market", at:"2027-12-30T17:00:00Z" };
const task = { stage:0, history:[job], id:"a" };

test("Cuối ngày giữ lần nộp đầu theo giờ Việt Nam cả khi chuyển bước", () => {
  const result = eveningReport([{stage:4,history:[job,save,save,{action:"approve"},
    {...job,due:"2027-12-30"},save,job,{...save,at:"2027-12-31T17:00:00Z"}]}],today);
  assert.equal(result.submitted.length,2);
  assert.equal(result.onTime,1);
  assert.equal(result.carry.length,0);
});

test("Tách phiếu tồn và hạn ngày đầu năm, bỏ qua tạm dừng, đã khép và giao lại", () => {
  const tomorrow = {...job,due:"2028-01-01"};
  const result = eveningReport([task,{...task,id:"b",history:[job,tomorrow]},
    {...task,paused:true},{...task,history:[job,{action:"reject"}]},
    {...task,id:"c",history:[{...job,due:"2027-12-29"}]},
    {...task,history:[{...job,due:"2028-01-02"}]}],today);
  assert.equal(result.tomorrow,"2028-01-01");
  assert.deepEqual(result.carry.map(j => j.id),["c","a"]);
  assert.deepEqual(result.upcoming.map(j => j.id),["b"]);
});
