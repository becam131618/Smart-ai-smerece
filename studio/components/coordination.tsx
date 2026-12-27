import Link from "next/link";
import type { Task } from "@/lib/db";
import { assignments, briefs, recommendations, workQueue } from "@/lib/coordination";
import { roomKeys } from "@/lib/rooms";
import { office } from "@/lib/catalog";
import { vietnamDay } from "@/lib/sales-board";
import { localModel } from "@/lib/drafting";
import { AssignmentForm } from "./assignment-form";

const name = (key: string) => office.find(([room]) => room === key)?.[1];
const route = (room: string, id: string) => "?m=" + room + "&id=" + id;

export function WorkQueue({ tasks }: { tasks: Task[] }) {
  const today = vietnamDay(new Date().getTime());
  const queue = workQueue(tasks, today);
  if (!queue.length) return null;
  return <section className="panel stack">
    <h3>Việc đang chờ các phòng</h3>
    <small>{queue.length} việc · {queue.filter(a => a.late).length} quá hạn · Không tính nhiệm vụ tạm dừng</small>
    {queue.map(a => <div className="entry stack" key={a.id + a.room}>
      <strong>{a.title} · {name(a.room)}</strong>
      <span>{a.urgent && "Ưu tiên cao · "}{a.late ? "Quá hạn" : "Hạn nộp"} {a.due}</span>
      <div className="row flex-wrap">
        <Link className="outlineBtn" href={route(a.room, a.id)}>Mở phiếu</Link>
        <Link className="outlineBtn" href={route("director", a.id) + "#coordination"}>Xem phân công</Link>
      </div>
    </div>)}
  </section>;
}

export function Coordination({ t, edit }: { t: Task; edit: boolean }) {
  if (t.stage >= 4) return null;
  const today = vietnamDay(new Date().getTime());
  const jobs = assignments(t);
  const submitted = jobs.filter(j => j.submitted).length;
  const suggestions = recommendations(t, today);
  const choices = roomKeys(t.stage).map(room => ({
    room, brief: briefs[room], assigned: jobs.some(a => a.room === room),
  }));
  return <section id="coordination" className="recommendation stack" aria-label="Điều phối phòng ban">
    <h3>Điều phối phòng ban</h3>
    <small>Gợi ý theo quy tắc từ hồ sơ đã lưu. Quản lý xác nhận việc giao và duyệt từng bước.</small>
    {jobs.length > 0 && <>
      <strong>Đã nộp {submitted}/{jobs.length} phiếu được giao</strong>
      <progress aria-label="Tiến độ nộp phiếu" value={submitted} max={jobs.length} />
      {jobs.map(j => <Link className="entry stack" key={j.room} href={route(j.room, t.id)}>
        <span>{name(j.room)} · {j.submitted ? "Đã nộp" : t.paused ? "Tạm dừng" :
          (j.urgent ? "Ưu tiên cao · " : "") + (j.due < today ? "Quá hạn " : "Hạn ") + j.due}</span>
        <p>{j.note}</p>
      </Link>)}
      {submitted < jobs.length && <small>Chuyển bước sẽ khép lại các phân công hiện tại, kể cả việc chưa nộp.</small>}
    </>}
    {!t.paused && <>
      {suggestions.length ? <details open>
        <summary>Đề xuất cho bước hiện tại ({suggestions.length})</summary>
        {suggestions.map((s, i) => <div className="entry" key={i}>
          <Link href={s.room === "director" ? "#quotes" : route(s.room, t.id)}>{name(s.room)} ↗</Link>
          <p>{s.text}</p>
        </div>)}
      </details> : <p>Kiểm tra các hồ sơ đã nộp trước khi quyết định.</p>}
      {edit && <AssignmentForm id={t.id} version={t.version} today={today} choices={choices} ai={!!localModel()} />}
    </>}
  </section>;
}

export function RoomAssignment({ t, room }: { t: Task; room: string }) {
  const job = assignments(t).find(j => j.room === room);
  if (!job) return null;
  return <section className="recommendation stack" aria-label="Yêu cầu của Giám đốc">
    <strong>Yêu cầu của Giám đốc · Hạn {job.due}</strong>
    <p>{job.note}</p>
    <small>{job.submitted ? "Đã nộp phiếu" : t.paused ? "Tạm dừng" : "Lưu hồ sơ để nộp phiếu cho Giám đốc."}</small>
    <Link href={route("director", t.id) + "#coordination"}>Xem tiến độ phân công</Link>
  </section>;
}
