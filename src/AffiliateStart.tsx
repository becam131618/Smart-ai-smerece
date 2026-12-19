import { useState } from "react";

import { platforms } from "./platforms";
const steps = ["Chưa đăng ký", "Đã gửi hồ sơ", "Đã được duyệt", "Cần bổ sung"];
function key(name: string) {
  return "smart-affiliate-stage:" + name;
}
export function readStage(name: string) {
  try {
    const saved = localStorage.getItem(key(name));
    if (saved && steps.includes(saved)) return saved;
  } catch {
    return steps[0];
  }
  return steps[0];
}
export function Platform({
  name,
  url,
  guide,
  action,
  onStage,
}: (typeof platforms)[number] & { onStage?: (s: string) => void }) {
  const [stage, setStage] = useState(() => readStage(name));
  const [error, setError] = useState(false);
  return (
    <details className="border-t border-slate-400/20 py-3">
      <summary>
        {name} · {stage}
      </summary>
      <p className="my-3">{guide}</p>
      <a
        className="inline-flex items-center min-h-11"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {action} ↗
      </a>
      <label>
        Tiến độ tự ghi nhận
        <select
          aria-label={"Tiến độ " + name}
          value={stage}
          onChange={(e) => {
            try {
              localStorage.setItem(key(name), e.target.value);
              setStage(e.target.value);
              onStage?.(e.target.value);
              setError(false);
            } catch {
              setError(true);
            }
          }}
        >
          {steps.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert">Không lưu được tiến độ trên trình duyệt này.</p>
      )}
      <p className="mt-2">
        {stage === steps[0]
          ? "Chuẩn bị đường dẫn kênh bạn sẽ dùng để giới thiệu sản phẩm."
          : stage === steps[1]
            ? "Theo dõi thông báo xét duyệt trên sàn."
            : stage === steps[2]
              ? "Tạo liên kết tiếp thị trong tài khoản của bạn trên sàn. Trong Marketing, chọn đúng sản phẩm trong kho rồi nhập liên kết và tỷ lệ hoa hồng."
              : "Xem yêu cầu bổ sung trong tài khoản chính thức và cập nhật hồ sơ tại đó."}
      </p>
    </details>
  );
}
export function AffiliateStart() {
  return (
    <section>
      <h2>Bắt đầu làm Affiliate</h2>
      <p className="my-3">
        Chọn một sàn để xem cách đăng ký. Tiến độ do bạn cập nhật trên thiết bị,
        chưa đồng bộ với sàn.
      </p>
      {platforms.map((p) => (
        <Platform key={p.name} {...p} />
      ))}
      <small>
        Chỉ nhập thông tin xác minh và thanh toán trên kênh chính thức của sàn.
        Không gửi mật khẩu hoặc OTP cho người khác.
      </small>
    </section>
  );
}
