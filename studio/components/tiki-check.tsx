"use client";

import { useActionState } from "react";
import { checkTiki } from "@/lib/hunt";

export function TikiCheck({ id, version, code, children }: {
  id: string;
  version: number;
  code: string;
  children: React.ReactNode;
}) {
  const [status, run, pending] = useActionState(async () => {
    try {
      return await checkTiki(id, version, code);
    } catch {
      return { message: "Không thể kiểm tra Tiki. Hãy thử lại.", blocked: false };
    }
  }, null);
  return (
    <div className="stack">
      <form action={run}>
        <button className="outlineBtn" disabled={pending}>
          {pending ? "Đang kiểm tra Tiki…" : "Kiểm tra giá, ảnh và tồn kho"}
        </button>
      </form>
      <small role="status">
        {pending ? "Đang đọc trang sản phẩm…" : status?.message ||
          "Kiểm tra theo giá đã lưu. Tồn kho có thể thay đổi."}
      </small>
      {!pending && !status?.blocked && children}
    </div>
  );
}
