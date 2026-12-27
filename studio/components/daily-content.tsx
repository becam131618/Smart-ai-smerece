"use client";

import { editContent } from "@/lib/actions";
import { useState, useTransition } from "react";
import type { dailyContent, ContentVersion } from "@/lib/daily-content";

const labels = {
  headline: "Tiêu đề",
  body: "Bài đăng",
  script: "Kịch bản video",
  cta: "Lời kêu gọi hành động",
};

type Draft = ReturnType<typeof dailyContent>;
const keys = Object.keys(labels) as (keyof Draft)[];

export type ContentContext = { id: string; version: number; revision: number };
const states = { pending: "Chờ duyệt", approved: "Đã duyệt", revise: "Cần chỉnh sửa" };

function Download({ item }: { item: ContentVersion }) {
  const text = [item.date + " · " + item.campaign.channel,
    ...keys.map(key => labels[key] + "\n" + item.draft[key])].join("\n\n");
  return <a className="outlineBtn" download={"noi-dung-" + item.date + "-v" + item.number + ".txt"}
    href={"data:text/plain;charset=utf-8," + encodeURIComponent(text)}>Tải bản đã duyệt</a>;
}

export function Library({ library }: { library: ContentVersion[] }) {
  if (!library.length) return null;
  return <section className="stack">
    <h3>Kho nội dung · {library.length} phiên bản</h3>
    {[...library].reverse().map((item, i) => (
      <details key={library.length - i}>
        <summary>{item.date} · {item.campaign.name} · {item.campaign.channel} · Bản {item.number} · {states[item.status]}</summary>
        {keys.map(key => <div className="entry whitespace-pre-wrap" key={key}>
          <strong>{labels[key]}</strong><p>{item.draft[key]}</p>
        </div>)}
        {item.status === "approved" && <Download item={item} />}
      </details>
    ))}
  </section>;
}

export function DailyContent({ date, channel, initial, saved, context }: {
  date: string; channel: string; initial: Draft; saved?: ContentVersion; context: ContentContext;
}) {
  const [draft, setDraft] = useState(saved?.draft ?? initial);
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  const complete = keys.every(key => draft[key].trim());
  const changed = keys.some(key => draft[key].trim() !== saved?.draft[key]);
  function submit(decision: ContentVersion["status"]) {
    start(async () => {
      setError(await editContent({ ...context, date, decision,
        draft: decision === "pending" ? draft : undefined }));
    });
  }

  return (
    <details>
      <summary>Soạn nội dung ngày {date}</summary>
      <div className="stack">
        <p>Bản mẫu cục bộ. Kiểm tra thông tin sản phẩm và quyền sử dụng hình ảnh. Lưu trước khi chuyển tuần hoặc rời trang. Chỉ phiên bản mới nhất được xét duyệt.</p>
        {channel === "Zalo" && <p>Chỉ gửi cho người đã đồng ý nhận tin.</p>}
        {keys.map(key => (
          <label key={key}>
            {labels[key]}
            <textarea disabled={busy} maxLength={4000} rows={key === "script" ? 6 : 3} value={draft[key]}
              onChange={event => {
                setError("");
                setDraft({ ...draft, [key]: event.target.value });
              }} />
          </label>
        ))}
        <p role="status">{busy ? "Đang lưu…" : error || (changed ? "Chưa lưu" :
          "Bản " + saved!.number + " · " + states[saved!.status])}</p>
        {changed ? (
          <button type="button" className="primary" disabled={!complete || busy}
            onClick={() => submit("pending")}>Lưu phiên bản</button>
        ) : saved?.status === "pending" ? (
          <div className="row">
            <button type="button" className="primary" disabled={busy}
              onClick={() => submit("approved")}>Duyệt bản này</button>
            <button type="button" className="outlineBtn" disabled={busy}
              onClick={() => submit("revise")}>Yêu cầu chỉnh sửa</button>
          </div>
        ) : saved?.status === "approved" ? <Download item={saved} /> :
          <small>Sửa nội dung rồi lưu phiên bản mới để trình duyệt lại.</small>}
      </div>
    </details>
  );
}
