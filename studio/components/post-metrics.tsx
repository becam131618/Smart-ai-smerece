"use client";

import { useState, useTransition } from "react";
import { saveMetrics } from "@/lib/actions";
import { metricKeys, metricLabels, type Metrics } from "@/lib/performance";
import type { ContentContext } from "./daily-content";

export function PostMetrics({ context, index, saved, editable }: {
  context: ContentContext; index: number; saved?: Metrics; editable: boolean;
}) {
  const [busy, start] = useTransition();
  const [message, setMessage] = useState("");
  if (!editable && !saved) return null;
  return (
    <details>
      <summary>{saved ? "Số liệu đã lưu" : "Nhập số liệu bài đăng"}</summary>
      <p>Nhập tổng lũy kế của bài. Lần lưu mới thay thế số cũ. Chỉ phân bổ mỗi đơn và chi phí một lần.
        Tiền tính bằng đồng. Chi phí khác không gồm quảng cáo.</p>
      <form className="stack" onChange={() => setMessage("")} onSubmit={event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        start(async () => {
          const error = await saveMetrics({ ...context, index }, values);
          setMessage(error || "Đã lưu số liệu bài đăng.");
        });
      }}>
        {metricKeys.map(key => (
          <label key={key}>{metricLabels[key]}
            <input required name={key} inputMode="numeric" pattern="[0-9]{1,12}" maxLength={12}
              defaultValue={saved?.[key] ?? ""} disabled={!editable || busy} />
          </label>
        ))}
        {editable && <button className="primary" disabled={busy}>Lưu số liệu</button>}
        <span role="status">{busy ? "Đang lưu…" : message}</span>
      </form>
    </details>
  );
}
