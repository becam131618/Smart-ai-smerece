import Link from "next/link";
import {
  Bot,
  Wallet,
  ChartLine,
  ListChecks,
  Clock,
  ArrowUpRight,
} from "lucide-react";
import type { Task } from "@/lib/db";
import { actions, stages } from "@/lib/catalog";
import { queues } from "@/lib/overview";
import { vietnamDay } from "@/lib/sales-board";
import { transaction } from "@/lib/db";
import { Goal } from "./goal";
import { People } from "./rooms";

export function ReviewList({ tasks,goals }: { tasks: Task[];goals:import("@/lib/operations").Objective[] }) {
  const { pending } = queues(tasks);
  return (
    <section className="panel" id="pending">
      <h3>Công việc chờ duyệt ({pending.length+goals.length})</h3>
      {goals.map(g=><Link key={g.id} className="line" href={"?m=director#goal-"+g.id}>{g.title} · {g.state==="plan"?"Kế hoạch":"Kết quả"}</Link>)}
      {!pending.length && !goals.length && <p>Không có nhiệm vụ chờ duyệt.</p>}
      {pending.map((row) => (
        <Link className="line justify-between" key={row.href} href={row.href}>
          <span>
            {row.title}
            <small className="block">{row.reason}</small>
          </span>
          <ArrowUpRight />
        </Link>
      ))}
    </section>
  );
}

export async function Overview({
  tasks,
  edit,
  full, scope, reviewing, working,
}: {
  tasks: Task[];
  edit: boolean;
  full: boolean; scope:string; reviewing:number; working:number;
}) {
  const { running, pending } = queues(tasks);
  const today = vietnamDay(new Date().getTime());
  const totals = await transaction(async(db,user)=>user?.office_id===scope ?
    (await db.query<{revenue:string|null;profit:string|null}>("select * from studio.month_totals()")).rows[0] : undefined);
  const revenue = totals?.revenue == null ? null : BigInt(totals.revenue);
  const profit = totals?.profit == null ? null : BigInt(totals.profit);
  const period =
    "Tháng " + today.slice(5, 7) + "/" + today.slice(0, 4) + " · VND";
  const recent = tasks
    .flatMap((t) => t.history.map((h) => ({ ...h, title: t.title, id: t.id })))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 6);
  return (
    <>
      <div className="metrics">
        <article className="panel">
          <h3>
            <Wallet /> Doanh thu
          </h3>
          <strong>
            {!totals ? "Chưa có quyền xem" : revenue !== null
              ? revenue.toLocaleString("vi-VN")
              : "Chưa ghi nhận"}
          </strong>
          <small>Sổ văn phòng · {period}</small>
        </article>
        <article className="panel">
          <h3>
            <ChartLine /> Lợi nhuận
          </h3>
          <strong>
            {!totals ? "Chưa có quyền xem" : profit !== null
              ? profit.toLocaleString("vi-VN")
              : "Chưa đủ dữ liệu"}
          </strong>
          <small>Theo sổ đã ghi nhận · {period}</small>
        </article>
        <Link className="panel" href="?m=tasks#running">
          <h3>
            <ListChecks /> Đang xử lý
          </h3>
          <strong>{running.length+working}</strong>
          <small>Xem nhiệm vụ ↗</small>
        </Link>
        <Link className="panel" href="?m=tasks#pending">
          <h3>
            <Clock /> Chờ duyệt
          </h3>
          <strong>{pending.length+reviewing}</strong>
          <small>Xem hàng chờ ↗</small>
        </Link>
      </div>
      <section className="panel stack directorBox">
        <h3 className="row">
          <Bot /> Giám đốc AI
        </h3>
        {!edit ? (
          <p>Bạn chỉ có quyền xem. Quản lý mới có thể giao nhiệm vụ.</p>
        ) : full ? (
          <p className="warning">Đã đạt hạn mức nhiệm vụ.</p>
        ) : (
          <>
            <p>Tiếp nhận mục tiêu · Bạn duyệt từng bước</p>
            <Goal scope={scope} />
          </>
        )}
        <Link href="?m=director">Mở Giám đốc AI ↗</Link>
      </section>
      <section className="team stack">
        <h3>Đội ngũ nhân viên AI</h3>
        <People tasks={tasks} compact />
      </section>
      <section className="panel">
        <h3>Tiến độ công việc</h3>
        {!tasks.length && <p>Chưa có nhiệm vụ ở đây.</p>}
        {tasks.slice(0, 5).map((t) => (
          <Link
            className="line justify-between"
            key={t.id}
            href={"?m=director&id=" + t.id + "#task-review"}
          >
            <span>
              {t.title}
              <small className="block">
                {t.paused && "Tạm dừng · "}
                {stages[t.stage]} · Đã qua {t.stage}/4 bước
              </small>
            </span>
            <ArrowUpRight />
          </Link>
        ))}
        <Link href="?m=tasks">Tất cả công việc ↗</Link>
      </section>
      <section className="panel">
        <h3>Hoạt động gần đây</h3>
        {!recent.length && <p>Chưa có hoạt động.</p>}
        {recent.map((h, i) => (
          <Link className="entry block" href={"?m=director&id=" + h.id} key={i}>
            {actions[h.action] ?? "Cập nhật nhiệm vụ"} · {h.title}
            <small className="block">
              {new Date(h.at).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              })}
            </small>
          </Link>
        ))}
      </section>
    </>
  );
}
