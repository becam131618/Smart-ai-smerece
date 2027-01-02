"use client";

import { useState } from "react";
import { probeLocalAI } from "@/lib/tool-actions";

export function OllamaCheck({ edit }: { edit: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Chưa kiểm tra trong lần mở trang này.");
  async function check() {
    setBusy(true);
    setMessage("Đang kiểm tra mô hình và tạo phản hồi thử…");
    try {
      setMessage(await probeLocalAI());
    } catch {
      setMessage("Không thực hiện được kiểm tra. Hãy tải lại trang và thử lại.");
    } finally {
      setBusy(false);
    }
  }
  return <section className="panel stack" aria-label="Ollama cục bộ">
    <h3>Ollama cục bộ</h3>
    <p>Kiểm tra mô hình trên máy chủ Studio bằng một câu thử cố định. Không gửi hồ sơ hay dữ liệu khách hàng.</p>
    {edit ? <>
      <button type="button" className="primary" disabled={busy} onClick={check}>
        {busy ? "Đang kiểm tra…" : "Kiểm tra Ollama"}
      </button>
      <small role="status">{message}</small>
    </> : <small>Chỉ quản lý có thể kiểm tra kết nối.</small>}
  </section>;
}
