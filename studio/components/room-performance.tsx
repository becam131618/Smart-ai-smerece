import Link from "next/link";
import { office } from "@/lib/catalog";
import type { Task } from "@/lib/db";
import { roomPerformance } from "@/lib/room-performance";
import { vietnamDay } from "@/lib/sales-board";

export function RoomPerformance({ tasks }: { tasks: Task[] }) {
  const rows = roomPerformance(tasks, vietnamDay(new Date().getTime()));
  const active = rows.filter(r => r.pending || r.submitted);
  const name = (room: string) => office.find(([key]) => key === room)?.[1];
  return <section className="panel stack" aria-label="Hiệu suất phòng ban">
    <details>
      <summary>Hiệu suất phòng ban · {active.length}/{rows.length} phòng có dữ liệu</summary>
      <div className="stack">
        <small>Tỷ lệ đúng hạn tính trên các phiếu đã nộp trong toàn bộ lịch sử. Chỉ tính lần lưu đầu sau mỗi lần giao, theo giờ Việt Nam. Phiếu đang chờ loại trừ nhiệm vụ tạm dừng.</small>
        {active.map(row => <div className="entry stack" key={row.room}>
          <strong>{name(row.room)} · {row.rate === null ? "Chưa có phiếu đã nộp" : row.rate + "% đúng hạn"}</strong>
          <span>Đúng hạn {row.onTime}/{row.submitted} · Nộp trễ {row.late}</span>
          <span>Đang chờ {row.pending} · Quá hạn {row.overdue}</span>
          <p>{row.advice}</p>
          {row.nextId && <Link href={"?m=" + row.room + "&id=" + row.nextId}>Xem phiếu ưu tiên ↗</Link>}
        </div>)}
        {active.length < rows.length && <small>Chưa có dữ liệu đánh giá · {rows.filter(r => !r.pending && !r.submitted).map(r => name(r.room)).join(", ")}</small>}
      </div>
    </details>
  </section>;
}
