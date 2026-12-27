"use client";

import Link from "next/link";
import { useState } from "react";
import { switchLead } from "@/lib/actions";
import { groups, type salesBoard } from "@/lib/sales-board";

export function SalesBoard({ rows, today, edit }: {
  rows: ReturnType<typeof salesBoard>; today: string; edit: boolean;
}) {
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  if (!rows.length) return null;
  const visible = rows.filter(row =>
    (!filter || (filter === "due" ? row.priority <= 1 : row.group === filter)) &&
    [row.alias, row.channel, row.product, row.title].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <section className="panel stack" aria-label="Điều hành bán hàng">
      <h3>Điều hành bán hàng</h3>
      <small>{rows.length} hồ sơ · Ngày Việt Nam khi mở trang {today}</small>
      <div className="reportMetrics">
        {groups.slice(0, 3).map(group => <div key={group}>{group}
          <strong>{rows.filter(row => row.group === group).length}</strong>
        </div>)}
        <div>Quá hẹn<strong>{rows.filter(row => row.priority === 0).length}</strong></div>
        <div>Hẹn hôm nay<strong>{rows.filter(row => row.priority === 1).length}</strong></div>
      </div>
      <details>
        <summary>Cách phân loại và sắp xếp</summary>
        <p>Khách quan tâm thuộc nhóm nóng. Khách đang tư vấn hoặc hẹn lại thuộc nhóm ấm. Khách mới thuộc nhóm lạnh. Hồ sơ thiếu trạng thái chờ phân loại.</p>
        <p>Ưu tiên lịch quá hẹn, hôm nay rồi đến lịch tương lai. Nhiệm vụ tạm dừng và khách ngừng liên hệ được tách khỏi lịch chăm sóc.</p>
      </details>
      <label>Lọc hồ sơ
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">Tất cả</option>
          <option value="due">Quá hẹn và hôm nay</option>
          {groups.map(group => <option key={group}>{group}</option>)}
        </select>
      </label>
      <label>Tìm theo bí danh, sản phẩm, nhiệm vụ hoặc kênh
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <small>Chỉ liên hệ khi khách đồng ý. Không tự gửi tin. Lưu chỉnh sửa trước khi chuyển hồ sơ chung của nhóm.</small>
      <details open>
        <summary>Danh sách khách ({visible.length})</summary>
        {visible.map(row => (
          <div key={row.id + ":" + row.index} className="entry stack">
            <strong>{row.alias} · {row.group}</strong>
            <small>{[row.title, row.product, row.channel, row.status].filter(Boolean).join(" · ")}</small>
            {row.priority < 4 && <b>{row.appointment}</b>}
            <span>{row.action}</span>
            {row.index < 0 ? (
              <Link href={"?m=customers&id=" + row.id + "#lead-sheet"}>Xem khách đang mở</Link>
            ) : edit && !row.paused ? (
              <form action={switchLead}>
                <input type="hidden" name="id" value={row.id} />
                <input type="hidden" name="version" value={row.version} />
                <button className="outlineBtn" name="index" value={row.index}>Chuyển sang {row.alias}</button>
              </form>
            ) : <Link href={"?m=customers&id=" + row.id + "#lead-sheet"}>Xem danh sách của nhiệm vụ</Link>}
          </div>
        ))}
      </details>
    </section>
  );
}
