"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { boardWeek, type BoardData } from "@/lib/marketing-board";

export function MarketingBoard({ data, initial }: { data: BoardData; initial: number }) {
  const [selected, select] = useState("");
  const [now, setNow] = useState(initial);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  if (!data.length) return null;
  const board = boardWeek(data, now, selected);
  const label = (i: number) => {
    const c = data[i];
    return [c.name, c.channel, c.title, c.previous && "Kế hoạch cũ", c.paused && "Tạm dừng"].filter(Boolean).join(" · ");
  };
  const rows = (posts: typeof board.week) => posts.map((post, i) => (
    <Link className="entry stack" key={i} href={"?m=calendar&id=" + data[post.index].id + "#production"}>
      <strong>{post.when.replace("T", " ")} · {post.done ? "Đã đăng" : post.late ? "Quá hạn" : "Đã lên lịch"}</strong>
      <span>{post.headline} · Bản {post.version}</span>
      <small>{label(post.index)}</small>
    </Link>
  ));
  return (
    <section className="panel stack" aria-label="Điều hành marketing">
      <h3>Điều hành marketing</h3>
      <small>Các nhiệm vụ ở giai đoạn marketing · Giờ Việt Nam</small>
      <div className="reportMetrics">
        <div>Lịch tuần<strong>{board.week.length}</strong></div>
        <div>Chờ duyệt<strong>{board.pending.length}</strong></div>
        <div>Quá hạn<strong>{board.overdue.length}</strong></div>
      </div>
      <h4 aria-live="polite">{board.start} – {board.end}</h4>
      <div className="row flex-wrap">
        <button type="button" className="outlineBtn" onClick={() => select(board.previous)}>Lùi 7 ngày</button>
        <button type="button" className="outlineBtn" onClick={() => select("")}>Tuần này</button>
        <button type="button" className="outlineBtn" onClick={() => select(board.next)}>Tiến 7 ngày</button>
        <label>Chọn ngày trong tuần<input type="date" value={selected} min="0001-01-08" max="9999-12-20"
          onChange={e => { if (e.target.validity.valid) select(e.target.value); }} /></label>
      </div>
      {board.week.length ? rows(board.week) : <small>Chưa có bài đăng trong tuần này.</small>}
      <small>Chờ duyệt, quá hạn và tiến độ tính trên toàn bộ thời gian.</small>
      <details>
        <summary>Bài chờ duyệt ({board.pending.length})</summary>
        {board.pending.map((item, i) => (
          <Link className="entry stack" key={i} href={"?m=campaign&id=" + data[item.index].id + "#production"}>
            <span>{item.date} · {item.headline} · Bản {item.version}</span>
            <small>{label(item.index)}</small>
          </Link>
        ))}
      </details>
      <details>
        <summary>Bài quá hạn ({board.overdue.length})</summary>
        {rows(board.overdue)}
      </details>
      <details>
        <summary>Tiến độ đăng theo chiến dịch</summary>
        <small>Tỷ lệ đã đăng trên tổng lịch đăng, bỏ qua lịch đã hủy.</small>
        {data.map((c, i) => (
          <Link className="entry stack" key={i} href={"?m=calendar&id=" + c.id + "#production"}>
            <strong>{label(i)}</strong>
            <small>{c.start} – {c.end}</small>
            {c.scheduled.length ? <>
              <progress aria-label={c.name} value={c.done} max={c.scheduled.length} />
              <span>Đã đăng {c.done}/{c.scheduled.length} bài</span>
            </> : <span>Chưa lên lịch</span>}
          </Link>
        ))}
      </details>
    </section>
  );
}
