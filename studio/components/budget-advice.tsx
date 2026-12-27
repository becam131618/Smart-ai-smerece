"use client";

import { useState } from "react";
import type { budgetAdvice } from "@/lib/budget-advice";

export function BudgetAdvice({ advice, revision }: {
  advice: NonNullable<ReturnType<typeof budgetAdvice>>; revision: number;
}) {
  const [message, setMessage] = useState("");
  const { name, channel, proposed, budget, notes, coverage, spent } = advice;
  return (
    <section className="recommendation stack" aria-label="Rà soát ngân sách">
      <h3>Rà soát ngân sách · {channel}</h3>
      <p>{name} · {coverage} bài có số liệu · Đã chi theo báo cáo {spent}</p>
      <small>Phân tích theo quy tắc từ số liệu nhập tay của chiến dịch này.</small>
      {notes.map(note => <p key={note}>{note}</p>)}
      {proposed !== null && <>
        <strong>Ngân sách đề xuất từ {Number(budget).toLocaleString("vi-VN")} đ xuống {spent}</strong>
        <small>Kiểm tra các khoản chưa nhập. Lưu hồ sơ để xác nhận và chia lại ngân sách toàn kỳ. Dự toán và quảng cáo bên ngoài giữ nguyên.</small>
        <input type="hidden" name="budgetRevision" value={revision} />
        <button className="outlineBtn" type="button" onClick={event => {
          const fields = event.currentTarget.form?.elements;
          const ads = fields?.namedItem("ads");
          const selected = fields?.namedItem("channel");
          if (!(ads instanceof HTMLInputElement && selected instanceof HTMLSelectElement)) return;
          if (ads.value !== budget || selected.value !== channel) {
            setMessage("Đã giữ nguyên ngân sách và kênh bạn đang chỉnh sửa.");
            return;
          }
          ads.value = proposed;
          setMessage("Đã điền đề xuất. Kiểm tra rồi chọn Lưu hồ sơ để xác nhận.");
        }}>Điền ngân sách đề xuất</button>
        <small role="status">{message}</small>
      </>}
    </section>
  );
}
