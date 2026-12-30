"use client";
import { useFormStatus } from "react-dom";
export function PlanSubmit({ again }: { again: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      aria-busy={pending}
      name="planning"
      value="begin"
    >
      {pending
        ? "Đang gửi yêu cầu phân tích…"
        : again
          ? "Thử lại với Ollama"
          : "Phân tích bằng Ollama"}
    </button>
  );
}
