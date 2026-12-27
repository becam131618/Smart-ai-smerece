import test from "node:test";
import assert from "node:assert/strict";
import { dayPlan, validateSelection } from "../lib/day-plan.ts";

const day = "2027-01-01";
const task = { stage: 0, history: [], dossier: {} };
const job = { action:"assign", room:"market", due:day };
test("Kế hoạch chỉ giao phòng còn thiếu, không giao lại trong cùng vòng", () => {
  assert.deepEqual(dayPlan(task,day).map(i => i.room).sort(),["market","source"]);
  for (const history of [[job],[job,{action:"save",note:"market"}]])
    assert.deepEqual(dayPlan({...task,history},day).map(i => i.room),["source"]);
  assert.deepEqual(dayPlan({...task,paused:true},day),[]);
  assert.deepEqual(dayPlan({...task,stage:4},day),[]);
  assert.deepEqual(dayPlan({...task,dossier:{market:{},source:{}}},day),[]);
});

test("Duyệt nhiều phòng chỉ chấp nhận tập con hợp lệ, không lặp", () => {
  validateSelection(task,day,["market","source"]);
  for (const rooms of [[],["market","market"],["market","finance"]])
    assert.throws(() => validateSelection(task,day,rooms));
  assert.throws(() => validateSelection({...task,history:[job]},day,["market"]));
});

test("Ưu tiên hẹn đến hạn và không đưa tên khách vào kế hoạch", () => {
  const sales = {...task,stage:3,other_leads:[],quotes:[],
    dossier:{customers:{alias:"Khách riêng",next:day,status:"Quan tâm"}}};
  const plan = dayPlan(sales,day);
  assert.equal(plan[0].room,"customers");
  assert.equal(plan[0].urgent,true);
  assert.ok(!JSON.stringify(plan).includes("Khách riêng"));
});
