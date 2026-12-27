import Link from "next/link";
import type { Task } from "@/lib/db";
import { morningReport, priorities } from "@/lib/morning";
import { vietnamDay } from "@/lib/sales-board";

export function MorningReport({ tasks }: { tasks: Task[] }) {
  const today = vietnamDay(new Date().getTime());
  const rows = morningReport(tasks, today);
  const items = rows.map(row => (
    <Link className="entry stack" key={row.id} href={row.href}>
      <strong>{priorities[row.priority]} · {row.title}</strong>
      <span>{row.reasons.join(" · ")} ↗</span>
    </Link>
  ));
  return <section className="panel stack" aria-label="Báo cáo đầu ngày">
    <h3>Báo cáo đầu ngày · {today.split("-").reverse().join("/")}</h3>
    <small>Giờ Việt Nam · Tổng hợp khi mở trang, bỏ qua nhiệm vụ tạm dừng và đã kết thúc.</small>
    {rows.length ? <>
      <strong>{rows.length} nhiệm vụ cần xem</strong>
      <small>Ưu tiên việc quá hạn, rủi ro tài chính, việc trong ngày rồi đến đơn chờ duyệt.</small>
      {items.slice(0,3)}
      {items.length > 3 && <details>
        <summary>Xem thêm {items.length - 3} nhiệm vụ</summary>
        <div className="stack">{items.slice(3)}</div>
      </details>}
    </> : <p>Chưa có việc ưu tiên, lịch hẹn đến hạn, cảnh báo dự toán hay đơn chờ duyệt.</p>}
  </section>;
}
