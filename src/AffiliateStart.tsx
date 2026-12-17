import { useState } from "react";

const platforms = [
  {
    name: "Shopee",
    url: "https://affiliate.shopee.vn/",
    action: "Mở Shopee Affiliate",
    guide:
      "Đăng nhập bằng tài khoản Shopee. Tìm chương trình dành cho người làm tiếp thị liên kết, kiểm tra yêu cầu về kênh nội dung và điền hồ sơ theo hướng dẫn.",
  },
  {
    name: "TikTok Shop",
    url: "https://shop.tiktok.com/business/vi/creator",
    action: "Xem TikTok Shop cho nhà sáng tạo",
    guide:
      "Mở TikTok trên điện thoại, vào Hồ sơ → ☰ → TikTok Studio. Tìm TikTok Shop cho nhà sáng tạo trong phần kiếm tiền và kiểm tra điều kiện tài khoản. Tên mục có thể thay đổi.",
  },
  {
    name: "Lazada",
    url: "https://www.lazada.vn/",
    action: "Mở Lazada Việt Nam",
    guide:
      "Tìm chương trình Tiếp thị liên kết trên trang Lazada Việt Nam. Kiểm tra điều kiện dành cho đối tác và đăng ký theo hướng dẫn của sàn.",
  },
];
const steps = ["Chưa đăng ký", "Đã gửi hồ sơ", "Đã được duyệt", "Cần bổ sung"];
function key(name: string) {
  return "smart-affiliate-stage:" + name;
}
function read(name: string) {
  try {
    const saved = localStorage.getItem(key(name));
    if (saved && steps.includes(saved)) return saved;
  } catch {
    return steps[0];
  }
  return steps[0];
}
function Platform({ name, url, guide, action }: (typeof platforms)[number]) {
  const [stage, setStage] = useState(() => read(name));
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
              ? "Tạo liên kết tiếp thị trong tài khoản của bạn trên sàn. Chọn đúng sản phẩm trong kho và nhập liên kết cùng tỷ lệ hoa hồng ở biểu mẫu bên dưới."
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
