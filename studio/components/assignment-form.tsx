"use client";

import { useState } from "react";
import { assignRoom, suggestAssignment } from "@/lib/director-actions";
import { office, staff } from "@/lib/catalog";
import { rooms } from "@/lib/rooms";

export function AssignmentForm({ id, version, today, choices, ai }: {
  id: string; version: number; today: string; ai: boolean;
  choices: { room: string; brief: string; assigned: boolean }[];
}) {
  const [room, setRoom] = useState(choices[0].room);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const chosen = choices.find(c => c.room === room)!;
  async function draft() {
    setError(false);
    setBusy(true);
    const text = await suggestAssignment(id, version, room).catch(() => null);
    setBusy(false);
    setError(!text);
    if (text) setPreview(text);
  }
  return <details>
    <summary>Phân công phòng ban</summary>
    <form action={assignRoom} className="stack">
      <label>Phòng nhận việc
        <select name="destination" value={room} disabled={busy} onChange={event => {
          setPreview("");
          setRoom(event.target.value);
          setError(false);
        }}>
          {choices.map(c => <option key={c.room} value={c.room}>
            {office.find(([key]) => key === c.room)?.[1]}
          </option>)}
        </select>
      </label>
      <small>Phụ trách · {staff[rooms[room].lead]}</small>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />
      <label>Yêu cầu và kết quả cần nộp
        <textarea name="instruction" required maxLength={500} rows={4} disabled={busy}
          value={drafts[room] ?? chosen.brief}
          onChange={event => setDrafts({ ...drafts, [room]: event.target.value })} />
      </label>
      {ai && !preview && <button type="button" className="outlineBtn" disabled={busy} onClick={draft}>
        {busy ? "Đang soạn…" : "Soạn gợi ý bằng AI cục bộ"}
      </button>}
      {preview && <section className="entry stack" aria-label="Bản nháp AI">
        <strong>Gợi ý từ hồ sơ đã lưu</strong>
        <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{preview}</p>
        <small>Kiểm tra nội dung trước khi thay yêu cầu đang nhập. Bạn vẫn cần xác nhận để giao việc.</small>
        <div className="row flex-wrap">
          <button type="button" className="outlineBtn" onClick={() => {
            setDrafts(previous => ({ ...previous, [room]: preview }));
            setPreview("");
          }}>Dùng gợi ý</button>
          <button type="button" className="outlineBtn" onClick={() => setPreview("")}>Bỏ qua</button>
        </div>
      </section>}
      {error && <small role="status">Không lấy được gợi ý. Đã giữ nội dung trước đó.</small>}
      <label>Hạn nộp theo giờ Việt Nam
        <input type="date" name="deadline" required min={today} max="9999-12-31" defaultValue={today} />
      </label>
      <label className="row"><input type="checkbox" style={{width:"auto"}} name="urgent" value="yes" />Ưu tiên cao</label>
      {chosen.assigned && <small>Giao lại sẽ thay yêu cầu hiện tại của phòng. Yêu cầu cũ vẫn còn trong lịch sử.</small>}
      <button className="primary" disabled={busy}>Xác nhận giao việc</button>
    </form>
  </details>;
}
