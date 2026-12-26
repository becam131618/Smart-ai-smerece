"use client";
import { useState } from "react";
import { draft } from "@/lib/hunt";
import { purposes, type Purpose } from "@/lib/drafting";
export function Draft({
  id,
  version,
  room,
  ai,
}: {
  id: string;
  version: number;
  room: Purpose;
  ai: boolean;
}) {
  const [preview, setPreview] = useState<Record<string, string> | null>(null);
  const [status, setStatus] = useState("");
  const busy = status === "Đang soạn…";
  async function compose(useAI: boolean) {
    setStatus("Đang soạn…");
    setPreview(null);
    const suggestion = await draft(id, version, room, useAI).catch(() => null);
    setPreview(suggestion);
    setStatus(
      suggestion
        ? useAI
          ? "Nháp AI cục bộ · Cần kiểm tra"
          : "Nháp theo mẫu · Cần kiểm tra"
        : "Không thể soạn. Kiểm tra nhiệm vụ hoặc dịch vụ cục bộ.",
    );
  }
  return (
    <section className="stack">
      <div className="row flex-wrap">
        <button
          type="button"
          className="outlineBtn"
          disabled={busy}
          onClick={() => compose(false)}
        >
          Soạn theo mẫu
        </button>
        {ai ? (
          <button
            className="outlineBtn"
            type="button"
            disabled={busy}
            onClick={() => compose(true)}
          >
            Soạn bằng AI cục bộ
          </button>
        ) : (
          <small>Chưa cấu hình AI cục bộ</small>
        )}
      </div>
      {status && <small role="status">{status}</small>}
      {preview && (
        <div className="stack">
          {Object.entries(purposes[room]).map(([key, title]) => (
            <p key={key}>
              <b>{title}</b>
              <br />
              {preview[key]}
            </p>
          ))}
          <button
            type="button"
            className="outlineBtn"
            onClick={(e) => {
              let count = 0;
              for (const [name, value] of Object.entries(preview)) {
                const field = e.currentTarget.form?.elements.namedItem(name);
                if (
                  (field instanceof HTMLInputElement ||
                    field instanceof HTMLTextAreaElement) &&
                  !field.value.trim()
                ) {
                  field.value = value;
                  count++;
                }
              }
              setStatus(
                count
                  ? "Đã điền ô trống. Kiểm tra rồi lưu hồ sơ."
                  : "Các ô đã có nội dung. Xóa ô muốn điền rồi thử lại.",
              );
            }}
          >
            Điền vào ô trống
          </button>
        </div>
      )}
    </section>
  );
}
