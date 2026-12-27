"use client";

import { useState } from "react";
import type { dailyContent } from "@/lib/daily-content";

const labels = {
  headline: "Tiêu đề",
  body: "Bài đăng",
  script: "Kịch bản video",
  cta: "Lời kêu gọi hành động",
};

type Draft = ReturnType<typeof dailyContent>;
const keys = Object.keys(labels) as (keyof Draft)[];

export function DailyContent({ date, channel, initial }: {
  date: string; channel: string; initial: Draft;
}) {
  const [draft, setDraft] = useState(initial);
  const [approved, setApproved] = useState(false);
  const complete = keys.every(key => draft[key].trim());
  const text = [date + " · " + channel, ...keys.map(key => labels[key] + "\n" + draft[key].trim())].join("\n\n");

  return (
    <details>
      <summary>Soạn nội dung ngày {date}</summary>
      <div className="stack">
        <p>Bản mẫu cục bộ. Kiểm tra thông tin sản phẩm và quyền sử dụng hình ảnh. Tải bản đã duyệt trước khi chuyển tuần hoặc rời trang để giữ các chỉnh sửa.</p>
        {channel === "Zalo" && <p>Chỉ gửi cho người đã đồng ý nhận tin.</p>}
        {keys.map(key => (
          <label key={key}>
            {labels[key]}
            <textarea rows={key === "script" ? 6 : 3} value={draft[key]}
              onChange={event => {
                setApproved(false);
                setDraft({ ...draft, [key]: event.target.value });
              }} />
          </label>
        ))}
        {approved ? (
          <a className="outlineBtn" download={"noi-dung-" + date + ".txt"}
            href={"data:text/plain;charset=utf-8," + encodeURIComponent(text)}>
            Tải bản đã duyệt
          </a>
        ) : (
          <button type="button" className="primary" disabled={!complete}
            onClick={() => setApproved(true)}>Duyệt bản này</button>
        )}
      </div>
    </details>
  );
}
