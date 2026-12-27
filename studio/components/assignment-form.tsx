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
  const [error, setError] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const chosen = choices.find(c => c.room === room)!;
  async function draft() {
    setBusy(true);
    const text = await suggestAssignment(id, version, room).catch(() => null);
    setBusy(false);
    setError(!text);
    if (text) setDrafts(previous => ({ ...previous, [room]: text }));
  }
  return <details>
    <summary>Phân công phòng ban</summary>
    <form action={assignRoom} className="stack">
      <label>Phòng nhận việc
        <select name="destination" value={room} disabled={busy} onChange={event => {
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
      {ai && <button type="button" className="outlineBtn" disabled={busy} onClick={draft}>
        {busy ? "Đang soạn…" : "Viết lại yêu cầu bằng AI cục bộ"}
      </button>}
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
