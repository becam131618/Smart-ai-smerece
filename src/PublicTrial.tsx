import { useState } from "react";
import { searchAddress, type PublicMarket } from "./publicMarket";
export type Trial = (
  market: PublicMarket,
  keyword: string,
  file?: File,
) => Promise<void>;
export function PublicTrial({
  market,
  trial,
}: {
  market: PublicMarket;
  trial: Trial;
}) {
  const [keyword, setKeyword] = useState("tai nghe");
  const [error, fail] = useState("");
  async function read(file?: File) {
    fail("");
    try {
      await trial(market, file ? "" : keyword, file);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Không đọc được trang.");
    }
  }
  const [open, toggle] = useState(false);
  return (
    <details
      className="team-result"
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary>Thử {market} không cần Affiliate</summary>
      {open && (
        <div className="grid gap-3 mt-3 min-w-0">
          <label>
            Từ khóa trên {market}
            <input
              value={keyword}
              maxLength={120}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="primary"
            disabled={!keyword.trim()}
            onClick={() => void read()}
          >
            Thử đọc trang công khai
          </button>
          {error && <p role="alert">{error}</p>}
          <small>
            Chỉ gửi từ khóa đến {market}. Sàn có thể yêu cầu đăng nhập hoặc chặn
            đọc trực tiếp. Không thay danh mục đã lưu.
          </small>
          {keyword.trim() && (
            <a
              href={searchAddress(market, keyword)}
              target="_blank"
              rel="noreferrer"
            >
              Mở kết quả trên {market} ↗
            </a>
          )}
          <small>
            Trên Safari, chờ hiện giá và ảnh, chọn Chia sẻ → Tùy chọn → Kho lưu
            trữ web (nếu có) → Lưu vào Tệp. Chỉ chọn trang công khai. Ứng dụng
            đọc bản lưu trên thiết bị.
          </small>
          <label>
            Đọc bản lưu {market}
            <input
              type="file"
              accept=".webarchive,.html,.htm"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void read(file);
              }}
            />
          </label>
          <small>
            Kiểm tra lại giá và phân loại tại sàn. Chưa xác minh hoa hồng hay xu
            hướng bán.
          </small>
        </div>
      )}
    </details>
  );
}
