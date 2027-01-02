"use client";
import { useFormStatus } from "react-dom";
export function PlanSubmit({ again }: { again: boolean }) {
  const { pending } = useFormStatus();
  return (
    <>
      <button
        disabled={pending}
        aria-busy={pending}
        name="planning"
        value="analyze"
      >
        {pending
          ? "Đang gửi yêu cầu…"
          : "Phân tích không gợi ý với Ollama (thử nghiệm)"}
      </button>
      <button
        disabled={pending}
        aria-busy={pending}
        name="planning"
        value="begin"
      >
        {pending
          ? "Đang gửi yêu cầu phân tích…"
          : again
            ? "Thử lại với gợi ý quy tắc"
            : "Phân tích bằng Ollama có gợi ý quy tắc"}
      </button>
      <small>
        Hai chế độ dùng chung hạn mức. Chọn từng lượt, không tự thử lại.
      </small>
    </>
  );
}
