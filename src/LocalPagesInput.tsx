import { useState } from "react";
import type { Trial } from "./PublicTrial";
import type { HuntMode } from "./quickHunt";
import type { PublicMarket } from "./publicMarket";

export function LocalPagesInput({
  mode,
  keyword,
  busy,
  trial,
}: {
  mode: HuntMode;
  keyword: string;
  busy: boolean;
  trial: Trial;
}) {
  const [message, tell] = useState("");
  const markets: PublicMarket[] =
    mode === "Shopee" || mode === "Lazada" ? [mode] : ["Shopee", "Lazada"];
  async function read(input: File[] | string) {
    tell("");
    try {
      await trial({ market: "both", keyword, localPages: { markets, input } });
    } catch (error) {
      tell(error instanceof Error ? error.message : "Không đọc được trang.");
    }
  }
  return (
    <details className="team-result grid gap-2 min-w-0">
      <summary>Đọc nhiều sản phẩm từ Safari</summary>
      <div className="grid gap-2 mt-2 min-w-0">
        <small>
          Đọc {markets.join(" và ")} theo bộ lọc ở trên. Trên Safari, mở trang
          kết quả công khai, cuộn để tải ảnh rồi chọn Chia sẻ → Tùy chọn → Lưu
          trữ web → Lưu vào Tệp.
        </small>
        <label>
          Chọn tối đa 5 trang Safari
          <input
            type="file"
            multiple
            disabled={busy}
            accept=".webarchive,.html,.htm"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (files.length) void read(files);
            }}
          />
        </label>
        <label>
          Hoặc dán vùng có ảnh, tên, giá và liên kết
          <textarea
            rows={2}
            disabled={busy}
            value=""
            onChange={() => {}}
            placeholder="Chạm và giữ để dán"
            onPaste={(e) => {
              e.preventDefault();
              void read(e.clipboardData.getData("text/html"));
            }}
          />
        </label>
        <small>
          Tổng tối đa 30 MB. Đọc tạm trên máy, chỉ tải ảnh từ nguồn khi hiển
          thị. Kiểm tra lại giá trên sàn.
        </small>
        {message && <p role="alert">{message}</p>}
      </div>
    </details>
  );
}
