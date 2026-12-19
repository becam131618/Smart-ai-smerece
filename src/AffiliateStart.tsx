import { useState, useSyncExternalStore } from "react";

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
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener("affiliate-stage", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("affiliate-stage", notify);
  };
}
export function useStage(name: string) {
  return useSyncExternalStore(subscribe, () => readStage(name));
}
function saveStage(name: string, value: string) {
  localStorage.setItem(key(name), value);
  window.dispatchEvent(new Event("affiliate-stage"));
}

export function Registration({ name }: { name: string }) {
  const platform = platforms.find((p) => p.name === name)!;
  const stage = useStage(name);
  const [error, tell] = useState(false);
  return (
    <details className="registration" key={name}>
      <summary>Hồ sơ đối tác · {stage}</summary>
      <p>{platform.guide}</p>
      <ol className="list-decimal pl-5 space-y-2 my-3">
        <li>
          Chuẩn bị đường dẫn kênh giới thiệu sản phẩm và kiểm tra điều kiện tham
          gia trên sàn.
        </li>
        <li>
          <a target="_blank" rel="noopener noreferrer" href={platform.url}>
            {platform.action} ↗
          </a>{" "}
          Chỉ nhập mật khẩu, OTP và thông tin thanh toán tại kênh chính thức.
        </li>
        <li>
          Quay lại đây, chọn tiến độ hồ sơ theo thông báo của {name}. Trạng thái
          do bạn ghi trên máy, không xác minh quyền API.
        </li>
      </ol>
      <div className="grid grid-cols-2 gap-2">
        {steps.map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={stage === value}
            className={stage === value ? "primary" : "accent"}
            onClick={() => {
              try {
                saveStage(name, value);
                tell(false);
              } catch {
                tell(true);
              }
            }}
          >
            {value}
          </button>
        ))}
      </div>
      {error && <p role="alert">Không lưu được tiến độ.</p>}
      <small className="mt-2">
        {stage === steps[2]
          ? "Lấy liên kết tiếp thị trong tài khoản của bạn. So khớp sản phẩm và tỷ lệ trước khi gắn liên kết trong Marketing."
          : stage === steps[3]
            ? "Kiểm tra yêu cầu bổ sung tại trang chính thức."
            : stage === steps[1]
              ? "Theo dõi phản hồi xét duyệt trong tài khoản trên sàn."
              : "Bạn có thể thử phân tích danh mục được cấp quyền trước khi đăng ký."}
      </small>
    </details>
  );
}
export function Platform({
  name,
  url,
  guide,
  action,
}: (typeof platforms)[number]) {
  const stage = useStage(name);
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
              saveStage(name, e.target.value);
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
