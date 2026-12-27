import Link from "next/link";
import type { Task } from "@/lib/db";
import { eveningReport } from "@/lib/evening";
import { vietnamDay } from "@/lib/sales-board";
import { office } from "@/lib/catalog";

const date = (day: string) => day.split("-").reverse().join("/");
const name = (room: string) => office.find(([key]) => key === room)?.[1];

export function EveningReport({ tasks }: { tasks: Task[] }) {
  const today = vietnamDay(new Date().getTime());
  const { tomorrow, submitted, onTime, carry, upcoming } = eveningReport(tasks, today);
  return <section className="panel stack" aria-label="Tổng kết cuối ngày">
    <details>
      <summary>Tổng kết cuối ngày · {date(today)} · {submitted.length} phiếu đã nộp</summary>
      <div className="stack">
        <small>Tính đến khi mở trang theo giờ Việt Nam. Mỗi lần giao chỉ tính lần lưu đầu tiên.</small>
        <strong>Nộp đúng hạn {onTime} · Nộp trễ {submitted.length - onTime}</strong>
        {submitted.map((s,i) => <div className="entry" key={i}>
          {name(s.room)} · {s.title} · {s.day <= s.due ? "Đúng hạn" : "Trễ hạn"} ({date(s.due)})
        </div>)}
        <h3>Đề xuất cho ngày {date(tomorrow)}</h3>
        <small>Rà soát việc tồn trước khi nhận thêm việc. Giữ nguyên hạn gốc và bỏ qua nhiệm vụ tạm dừng.</small>
        <strong>Còn tồn {carry.length} · Đến hạn ngày mai {upcoming.length}</strong>
        {!carry.length && !upcoming.length && <p>Không có phiếu cần chuyển tiếp hoặc đến hạn ngày mai.</p>}
        {[...carry, ...upcoming].map(j => <Link key={j.id + j.room} className="entry stack"
          href={"?m=director&id=" + j.id + "#coordination"}>
          <strong>{name(j.room)} · {j.title}</strong>
          <span>{j.late ? "Quá hạn" : j.due === today ? "Hạn hôm nay" : "Hạn ngày mai"} · {date(j.due)}{j.urgent && " · Ưu tiên cao"}</span>
          <span>{j.late ? "Kiểm tra nguyên nhân chậm" : j.due === today ? "Xác nhận tiến độ trước khi chuyển tiếp" : "Chuẩn bị nộp phiếu"} ↗</span>
        </Link>)}
      </div>
    </details>
  </section>;
}
