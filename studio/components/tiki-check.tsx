"use client";

import { useActionState } from "react";
import type { Task } from "@/lib/db";
import { checkTiki } from "@/lib/hunt";

export function TikiCheck({ id, version, code, checks, children }: {
  id: string;
  version: number;
  code: string;
  checks: Task["history"];
  children: React.ReactNode;
}) {
  const blocked = checks.find((h) => h.stock === "sold" || h.stock === "available")?.stock === "sold";
  const [status, run, pending] = useActionState(async () => {
    try {
      return await checkTiki(id, version, code);
    } catch {
      return "Không thể kiểm tra Tiki. Hãy thử lại.";
    }
  }, "");
  return (
    <div className="stack">
      <form action={run}>
        <button className="outlineBtn" disabled={pending}>
          {pending ? "Đang kiểm tra Tiki…" : "Kiểm tra giá, ảnh và tồn kho"}
        </button>
      </form>
      <small role="status">
        {pending ? "Đang đọc trang sản phẩm…" : status || checks[0]?.detail ||
          "Kiểm tra theo giá đã lưu. Tồn kho có thể thay đổi."}
      </small>
      {checks.length > 0 && (
        <details>
          <summary>Lịch sử kiểm tra ({checks.length})</summary>
          {checks.map((h, i) => (
            <div className="entry" key={i}>
              <small>{new Date(h.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</small>
              <p>{h.note}</p>
            </div>
          ))}
        </details>
      )}
      {blocked && <p>Đang chặn trình duyệt. Kiểm tra lại khi Tiki có hàng.</p>}
      {!pending && !blocked && !status && children}
    </div>
  );
}
