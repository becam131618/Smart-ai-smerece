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
