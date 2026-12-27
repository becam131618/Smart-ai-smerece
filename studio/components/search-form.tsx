"use client";
import { useActionState, startTransition } from "react";
import { scan } from "@/lib/hunt";
import { ScanButton } from "./scan-button";
const errors = new Map([
  [
    "keywordRequired",
    "Hãy nhập từ khóa khi tìm trên Shopee công khai hoặc Lazada.",
  ],
  [
    "noStructuredData",
    "Trang không trả dữ liệu sản phẩm có thể đọc. Có thể trang cần JavaScript hoặc đăng nhập. Chưa thể kết luận không có hàng.",
  ],
  [
    "denied",
    "Nguồn từ chối hoặc yêu cầu xác minh truy cập. Kiểm tra quyền mạng hoặc quyền truy cập nguồn.",
  ],
  ["redirected", "Trang yêu cầu chuyển hướng. Chưa đọc được sản phẩm."],
  ["tooLarge", "Phản hồi vượt 6 MB. Đã dừng đọc để bảo vệ máy chủ."],
  [
    "offline",
    "Không đọc được nguồn. Kiểm tra mạng hoặc quyền API. Kết quả trước đó vẫn được giữ.",
  ],
  [
    "badQuery",
    "Kiểm tra lại từ khóa và giá tối đa. Không nhập URL hoặc thông tin cá nhân.",
  ],
  ["unpaired", "Văn phòng chưa ghép nối Shopee Affiliate."],
  ["invalidSource", "Nguồn chưa trả sản phẩm có mã, giá và ảnh hợp lệ."],
  ["limited", "Nguồn đang giới hạn yêu cầu. Hãy thử lại sau."],
  [
    "noMatches",
    "Không có sản phẩm phù hợp. Thử thay đổi từ khóa hoặc ngân sách.",
  ],
]);
export function SearchForm({
  children,
  connected,
  previous,
}: {
  children: React.ReactNode;
  connected: boolean;
  previous?: { market: string; keyword: string; ceiling: string } | null;
}) {
  const [error, action, pending] = useActionState(scan, "");
  return (
    <form
      className="stack"
      action={action}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
    >
      {children}
      <fieldset disabled={pending} className="huntFields">
        <label>
          Nguồn hàng
          <select
            name="market"
            defaultValue={previous?.market || (connected ? "Shopee" : "Tiki")}
          >
            <option value="Shopee" disabled={!connected}>
              Shopee Affiliate{connected ? "" : " · Chưa ghép nối"}
            </option>
            <option>Shopee công khai</option>
            <option>Lazada</option>
            <option>Tiki</option>
          </select>
        </label>
        <label>
          Từ khóa
          <input
            name="keyword"
            maxLength={100}
            defaultValue={previous?.keyword}
            placeholder="Ví dụ, tai nghe"
          />
        </label>
        <label>
          Giá tối đa (đồng)
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={999999999999}
            defaultValue={previous?.ceiling}
            name="ceiling"
            placeholder="Không giới hạn"
          />
        </label>
      </fieldset>
      <p>
        Shopee công khai và Lazada cần từ khóa. Chỉ đọc được sản phẩm nếu trang
        công khai cung cấp dữ liệu. Để trống để khám phá trên Tiki hoặc Shopee
        Affiliate đã ghép nối.
      </p>
      <ScanButton pending={pending} />
      {error && (
        <p role="alert">{errors.get(error) || "Chưa đọc được nguồn."}</p>
      )}
    </form>
  );
}
