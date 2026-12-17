import { useState } from "react";
export function LocalEditor({
  body,
  change,
}: {
  body: string;
  change: (text: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [suggestion, set] = useState<{ original: string; text: string }>();
  const [error, fail] = useState(false);
  if (location.origin !== "http://127.0.0.1:4317") return null;
  return (
    <div className="my-3 rounded-xl border border-teal-500/30 p-3">
      <p>
        Chỉ gửi văn bản trong ô nội dung tới Ollama trên máy này. Kiểm tra giá
        và thông tin trước khi lưu.
      </p>
      <button
        type="button"
        className="accent"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          fail(false);
          set(undefined);
          try {
            const res = await fetch("/api/rewrite", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ body }),
            });
            if (!res.ok) throw Error();
            const result = await res.json();
            if (typeof result.body !== "string") throw Error();
            set({ original: body, text: result.body });
          } catch {
            fail(true);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Đang biên tập…" : "Biên tập với Ollama"}
      </button>
      {error && (
        <p role="alert">
          Không có bản sửa. Kiểm tra mô hình, giới hạn 6.000 ký tự và loại bỏ
          URL.
        </p>
      )}
      {suggestion && (
        <>
          {suggestion.original === body ? (
            <>
              <div className="whitespace-pre-wrap">{suggestion.text}</div>
              <button
                className="primary"
                onClick={() => {
                  change(suggestion.text);
                  set(undefined);
                }}
              >
                Dùng đề xuất
              </button>
            </>
          ) : (
            <p>Nội dung đã đổi. Hãy yêu cầu lại.</p>
          )}
        </>
      )}
    </div>
  );
}
