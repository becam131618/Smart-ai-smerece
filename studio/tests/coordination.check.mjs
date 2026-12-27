import { morningReport } from "../lib/morning.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { assignments, recommendations, workQueue } from "../lib/coordination.ts";
import { directorDraft } from "../lib/director-ai.ts";

const today = "2027-01-02";
const job = { action:"assign", room:"market", due:today, note:"Nghiên cứu" };
const save = { action:"save", note:"market" };
test("Chỉ tính phiếu nộp sau lần giao gần nhất trong vòng duyệt", () => {
  const t = { stage:0, history:[save, job, save] };
  assert.equal(assignments(t)[0].submitted,true);
  t.history.push(job);
  assert.equal(assignments(t)[0].submitted,false);
  for (const action of ["reject","approve"])
    assert.deepEqual(assignments({...t, history:[job,{action}]}),[]);
  const queue = workQueue([t,{...t,paused:true},{...t,history:[job,save]},
    {...t,history:[{...job,urgent:true}]},{...t,history:[{...job,due:"2027-01-01"}]}], today);
  assert.deepEqual(queue.map(a => [a.late,a.urgent]),[[true,false],[false,true],[false,false]]);
});

test("Tổng hợp rủi ro bán hàng không lộ tên khách", () => {
  const alias = "Khách nội bộ";
  const t = {stage:3, dossier:{customers:{alias,next:today,status:"Quan tâm"}},other_leads:[],
    quotes:[{alias,status:"pending",inputs:{price:"10",cost:"20",affiliate:false,other:"0",ads:"0",rate:"0",orders:"1"}}]};
  const summary = JSON.stringify(recommendations(t,today));
  assert.match(summary,/1 đơn có thể lỗ/);
  assert.match(summary,/1 hồ sơ/);
  assert.ok(!summary.includes(alias));
  assert.deepEqual(recommendations({...t,paused:true},today),[]);
});

test("Mô phỏng Ollama cục bộ, từ chối liên kết và mô hình đám mây", async () => {
  const draft = (instruction, model="local", done=true, done_reason="stop") => directorDraft(0,"market",[],model,async url => {
    assert.equal(url,"http://127.0.0.1:11434/api/generate");
    return Response.json({done, done_reason, response:JSON.stringify({instruction})});
  });
  assert.equal(await draft(job.note), job.note);
  await assert.rejects(draft(job.note,"local",false));
  await assert.rejects(draft(job.note,"local",true,"length"));
  await assert.rejects(draft("https://example.org"));
  await assert.rejects(draft(job.note,"test-cloud"));
});

test("Đầu ngày gom nhiệm vụ, ưu tiên trễ hẹn rồi đến rủi ro, bỏ phiếu đã nộp", () => {
  const t = { id:"a", title:"A", stage:0, history:[job] };
  const sales = { ...t, id:"b", stage:3, history:[], other_leads:[],
    dossier:{customers:{alias:"Riêng tư",status:"Quan tâm",next:"2027-01-01"}},
    quotes:[{alias:"Riêng tư",status:"pending",inputs:{price:"10",cost:"20",affiliate:false,other:"0",ads:"0",rate:"0",orders:"1"}}] };
  const loss = {...sales,id:"c",dossier:{}};
  const rows = morningReport([t,loss,sales,{...t,paused:true},{...t,stage:4},
    {...t,history:[job,save]},{...t,history:[{...job,due:"2027-01-03"}]}],today);
  assert.deepEqual(rows.map(r => r.id),["b","c","a"]);
  assert.equal(rows[0].reasons.length,2);
  assert.ok(!JSON.stringify(rows).includes("Riêng tư"));
  assert.match(rows[0].href,/customers&id=b#lead-sheet/);
  assert.match(rows[1].href,/#quotes/);
  assert.match(rows[2].href,/#coordination/);
});

test("Dự toán thiếu vốn và lỗ cùng xuất hiện trong một cảnh báo", () => {
  const finance = { mode:"Bán trực tiếp",price:"10",cost:"20",rate:"0",variable:"0",
    quantity:"1",opening:"0",ads:"0",production:"0",other:"0",payDay:today,receiveDay:"2027-01-03" };
  const rows = morningReport([{stage:2,history:[],dossier:{finance}}],today);
  assert.equal(rows[0].priority,1);
  assert.equal(rows[0].reasons.length,2);
});
