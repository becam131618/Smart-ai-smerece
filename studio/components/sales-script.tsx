"use client";

import { useState } from "react";
import { consultation, objections } from "@/lib/sales";

export function SalesScript({ source, need }: { source: Record<string, string>; need: string }) {
  const [topic, choose] = useState<keyof typeof objections>("price");
  const [message, setMessage] = useState("");
  const script = consultation(source, need, topic);
  return (
    <details className="recommendation">
      <summary>Tư vấn theo nhu cầu và xử lý từ chối</summary>
      <div className="stack">
        <small>Mô phỏng theo mẫu từ hồ sơ đã lưu. Xác minh giá, tồn kho và chính sách trước khi tư vấn.</small>
        <label>Chọn băn khoăn
          <select value={topic} onChange={event => {
            choose(event.target.value as keyof typeof objections);
            setMessage("");
          }}>
            {Object.entries(objections).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <p>{script.question}</p><p>{script.answer}</p>
        <p>{script.objection}</p><p>{script.reply}</p>
        <button type="button" className="outlineBtn" onClick={event => {
          let count = 0;
          for (const [key, text] of Object.entries(script)) {
            const field = event.currentTarget.form?.elements.namedItem(key);
            if (field instanceof HTMLTextAreaElement && !field.value.trim()) {
              field.value = text;
              count++;
            }
          }
          setMessage(count ? "Đã điền " + count + " ô trống. Kiểm tra trước khi lưu." : "Đã giữ nguyên kịch bản hiện tại.");
        }}>Điền tình huống vào ô trống</button>
        <small role="status">{message}</small>
      </div>
    </details>
  );
}
