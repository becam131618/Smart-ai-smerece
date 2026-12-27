"use client";

import { useState } from "react";
import { recordContact } from "@/lib/actions";
import { outcomes, suggestedDay, type Outcome } from "@/lib/contacts";

export function ContactForm({ id, version, room, today, current }: {
  id: string; version: number; room: string; today: string; current?: string;
}) {
  const [outcome, setOutcome] = useState<Outcome | "">("");
  const [appointment, setAppointment] = useState("");
  const suggested = outcome && suggestedDay(today, outcome);
  return (
    <details>
      <summary>Ghi nhận lần tư vấn</summary>
      <form action={recordContact} className="stack">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="version" value={version} />
        <input type="hidden" name="roomName" value={room} />
        <small>Lưu hồ sơ và kịch bản trước. Ghi nhận sẽ cập nhật trạng thái khách theo kết quả đã chọn.</small>
        <label>Kết quả trao đổi
          <select name="outcome" required value={outcome} onChange={e => setOutcome(e.target.value as Outcome | "")}>
            <option value="">Chọn kết quả</option>
            {outcomes.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label>Ghi chú tư vấn
          <textarea name="detail" maxLength={800} required placeholder="Tóm tắt trao đổi, tránh thông tin cá nhân" />
        </label>
        {suggested && <>
          <small>Gợi ý theo kết quả tư vấn. Chỉ hẹn khi khách đồng ý.</small>
          <button className="outlineBtn" type="button" onClick={() => setAppointment(suggested)}>
            Dùng ngày gợi ý {suggested}
          </button>
          <label>Ngày hẹn mới
            <input type="date" name="appointment" min={today} max="9999-12-31"
              value={appointment} onChange={e => setAppointment(e.target.value)} />
          </label>
          <small>{current ? "Để trống để giữ lịch " + current : "Để trống nếu chưa hẹn."}</small>
        </>}
        {outcome === "Ngừng liên hệ" && <strong>Lưu sẽ xóa lịch nhắc và ngừng gợi ý liên hệ.</strong>}
        <button className="primary">Lưu lần tư vấn</button>
      </form>
    </details>
  );
}
