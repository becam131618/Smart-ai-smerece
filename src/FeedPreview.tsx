import { vietnamDay } from "./marketEvidence";
import { Photo } from "./Photo";
import { money } from "./services";
import { summarizeSource, type Check } from "./sourceCheck";
import type { Product } from "./model";

export function FeedPreview({
  check,
  stock,
  track,
}: {
  check: Check;
  stock: Product[];
  track: () => void;
}) {
  const { active, outside, rates, links } = summarizeSource(
    check,
    stock,
    check.at,
  );
  const live = "url" in check.feed;
  return (
    <div className="grid gap-2 min-w-0" aria-live="polite">
      <b>3. Kết quả kiểm tra {check.feed.market}</b>
      <small>
        {live ? "Đã đọc URL" : "Đã đọc tệp trên thiết bị"} ·{" "}
        {new Date(check.at).toLocaleString("vi-VN")}
      </small>
      <p>
        {active.length} sản phẩm hợp lệ · {outside.length} ngoài kho · {rates}{" "}
        có tỷ lệ hoa hồng
      </p>
      {check.feed.market === "Shopee" && (
        <small>
          {links} liên kết tiếp thị cần đối chiếu tài khoản. Hãy kiểm tra đúng
          phân loại trước khi duyệt.
        </small>
      )}
      {check.items.length > active.length && (
        <small>
          Đã loại {check.items.length - active.length} ưu đãi hết hạn.
        </small>
      )}
      {(outside.length ? outside : active).slice(0, 2).map(({ p }) => (
        <div className="flex items-center gap-3 min-w-0" key={p.url}>
          <Photo p={p} />
          <div className="min-w-0 break-words">
            <a href={p.url} target="_blank" rel="noreferrer">
              {p.name}
            </a>
            <small>
              {money(p)} ·{" "}
              {p.feedCommission == null
                ? "Chưa rõ hoa hồng"
                : p.feedCommission + "% hoa hồng nguồn"}
            </small>
          </div>
        </div>
      ))}
      {!live && vietnamDay(check.at) !== vietnamDay(check.feed.at) ? (
        <small>Nhập tệp mới để theo dõi hôm nay.</small>
      ) : (
        active.length > 0 && (
          <>
            <small>
              {live
                ? "Tự quét lại URL này khi mở Tổng quan sang ngày mới."
                : "Chỉ theo dõi bản đã nhập. Khi có tệp mới, cần cập nhật thủ công."}{" "}
              Theo dõi một danh sách tại một thời điểm.
            </small>
            <button className="primary" onClick={track}>
              {live ? "Theo dõi URL mỗi ngày" : "Dùng tệp để theo dõi hôm nay"}
            </button>
          </>
        )
      )}
    </div>
  );
}
