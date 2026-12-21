import { useState } from "react";
import { gatewayOrigin, validPairToken, type ShopeeAccess } from "./shopee";

export function ShopeeGateway({
  access,
  busy,
  connect,
  status,
}: {
  access?: ShopeeAccess;
  busy: boolean;
  connect: (access?: ShopeeAccess) => void;
  status?: string;
}) {
  const [address, setAddress] = useState("");
  const [token, setToken] = useState("");
  const [open, setOpen] = useState(false);
  const origin = gatewayOrigin(address);
  if (access)
    return (
      <div className="grid gap-2 break-words">
        <b>Đã chọn {access.gateway}</b>
        <small role="status">
          {status ||
            "Chưa kiểm tra quyền đọc. Chạm Kiểm tra quyền đọc Shopee ở đầu mục này."}
        </small>
        <button className="accent" disabled={busy} onClick={() => connect()}>
          Ngắt máy chủ Shopee
        </button>
      </div>
    );
  return (
    <details
      onToggle={(e) => {
        setOpen(e.currentTarget.open);
        if (!e.currentTarget.open) setToken("");
      }}
    >
      <summary>Kết nối máy chủ HTTPS riêng</summary>
      {open && (
        <div className="grid gap-2 min-w-0">
          <small>
            Chỉ dùng máy chủ bạn quản lý. Cần quyền Shopee Open API. Không nhập
            mật khẩu hay khóa bí mật Shopee. Mã ghép nối chỉ giữ trong phiên.
          </small>
          <a
            href="https://github.com/becam131618/Smart-ai-smerece/blob/main/GATEWAY.md"
            target="_blank"
            rel="noreferrer"
          >
            Hướng dẫn thiết lập máy chủ ↗
          </a>
          <label>
            Địa chỉ máy chủ HTTPS
            <input
              type="url"
              autoComplete="off"
              autoCapitalize="none"
              placeholder="https://api.example.com"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value.trim());
                setToken("");
              }}
            />
          </label>
          {address && !origin && (
            <small>
              Chỉ nhập https:// và tên miền, không thêm đường dẫn hoặc tham số.
            </small>
          )}
          {origin && (
            <>
              <label>
                Mã ghép nối máy chủ
                <input
                  type="password"
                  autoComplete="off"
                  autoCapitalize="none"
                  value={token}
                  onChange={(e) => setToken(e.target.value.trim())}
                />
              </label>
              {token && !validPairToken(token) && (
                <small>Cần mã ghép nối 43 ký tự do bạn tạo riêng.</small>
              )}
              <small className="break-words">
                Khi kiểm tra hoặc tìm qua API, ứng dụng gửi mã và từ khóa (nếu
                có) đến {origin}.
              </small>
              <button
                type="button"
                className="primary"
                disabled={busy || !validPairToken(token)}
                onClick={() => {
                  connect({ gateway: origin, token });
                  setToken("");
                  setOpen(false);
                }}
              >
                Dùng máy chủ trong phiên này
              </button>
            </>
          )}
        </div>
      )}
    </details>
  );
}
