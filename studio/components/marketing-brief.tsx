"use client";

import { useState } from "react";
import type { marketingDraft } from "@/lib/marketing";
import { rooms, money } from "@/lib/rooms";

export function MarketingBrief({ draft, room }: {
  draft: NonNullable<ReturnType<typeof marketingDraft>>;
  room: string;
}) {
  const [status, setStatus] = useState("");
  return (
    <section className="recommendation stack" aria-label="Kế hoạch từ hồ sơ">
      <div>
        <h3>{room === "strategy" ? "Từ phân tích sản phẩm đã duyệt" : "Từ chiến lược đã lưu"}</h3>
        <small>Bản gợi ý theo quy tắc. Kiểm tra trước khi lưu, chưa phát sinh chi phí.</small>
      </div>
      {Object.entries(draft.fields).map(([key, value]) => {
        const field = rooms[room].fields.find(([name]) => name === key);
        return <div key={key}>
          <b>{field?.[1]}</b>
          <p className="whitespace-pre-wrap">{field?.[2] === "money" ? money(Number(value)) : value}</p>
        </div>;
      })}
      {draft.notes.length > 0 && <details open>
        <summary>Lưu ý trước khi lập kế hoạch</summary>
        {draft.notes.map((note, i) => <p key={i} className="whitespace-pre-wrap">{note}</p>)}
      </details>}
      <button type="button" className="outlineBtn" onClick={e => {
        let count = 0;
        for (const [name, value] of Object.entries(draft.fields)) {
          const field = e.currentTarget.form?.elements.namedItem(name);
          if ((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement ||
            field instanceof HTMLSelectElement) && !field.value.trim()) {
            field.value = value;
            count++;
          }
        }
        setStatus(count ? "Đã điền " + count + " mục. Kiểm tra rồi lưu hồ sơ." : "Đã giữ nguyên nội dung bạn nhập.");
      }}>Điền kế hoạch vào ô trống</button>
      {status && <small role="status">{status}</small>}
    </section>
  );
}
