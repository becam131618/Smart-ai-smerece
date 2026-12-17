import { useState } from "react";
import { hasLink, styles } from "./assist";
type Props = {
  prompt: (style: string) => string;
  apply?: (text: string) => void;
};
export function Assist({ prompt, apply }: Props) {
  const [open, toggle] = useState(false);
  return (
    <div className="my-3 rounded-xl bg-teal-500/10 p-3">
      <button
        type="button"
        className="accent"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        {open
          ? "Đóng hướng dẫn"
          : apply
            ? "Biên tập cùng ChatGPT"
            : "Phân tích cùng ChatGPT"}
      </button>
      {open && <Panel prompt={prompt} apply={apply} />}
    </div>
  );
}
function Panel({ prompt, apply }: Props) {
  const [style, choose] = useState(styles[0]);
  const [message, tell] = useState("");
  const [answer, set] = useState("");
  const [copied, mark] = useState("");
  const text = prompt(style);
  const stale = !!copied && copied !== text;
  return (
    <div className="space-y-3">
      <p>
        Chuyển thủ công. Kiểm tra và bỏ thông tin riêng trước khi sao chép. Ứng
        dụng không tự gửi dữ liệu.
      </p>
      {apply && (
        <label>
          Yêu cầu
          <select value={style} onChange={(e) => choose(e.target.value)}>
            {styles.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        1. Xem nội dung sẽ sao chép
        <textarea
          readOnly
          rows={5}
          value={text}
          onFocus={(e) => e.target.select()}
        />
      </label>
      {hasLink(text) ? (
        <p>Hãy bỏ liên kết trong văn bản trước khi tiếp tục.</p>
      ) : (
        <button
          type="button"
          className="primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              mark(text);
              tell("Đã sao chép. Mở ChatGPT rồi dán và gửi.");
            } catch {
              tell("Hãy chọn và sao chép thủ công trong ô trên.");
            }
          }}
        >
          Sao chép yêu cầu
        </button>
      )}
      <p role="status">
        {stale ? "Yêu cầu đã thay đổi. Hãy sao chép lại." : message}
      </p>
      <a
        className="inline-flex min-h-11 items-center"
        href="https://chatgpt.com/"
        target="_blank"
        rel="noopener noreferrer"
      >
        2. Mở ChatGPT ở thẻ mới ↗
      </a>
      {apply && (
        <>
          <label>
            3. Dán bản sửa từ ChatGPT
            <textarea
              rows={5}
              value={answer}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <p>
            Đối chiếu giá, thông số và lời quảng cáo trước khi dùng. Bạn vẫn cần
            lưu và duyệt lại.
          </p>
          {hasLink(answer) && (
            <p role="alert">Bỏ URL trong bản sửa. Liên kết được lấy từ kho.</p>
          )}
          <button
            type="button"
            className="primary"
            disabled={stale || !answer.trim() || hasLink(answer)}
            onClick={() => {
              apply(answer.trim());
              set("");
              mark("");
              tell("Đã đưa vào ô nội dung. Kiểm tra rồi lưu chỉnh sửa.");
            }}
          >
            Dùng bản sửa
          </button>
        </>
      )}
    </div>
  );
}
