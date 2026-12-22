import { slot } from "./campaign";
import { identify } from "./marketIdentity";
import type { Product, Draft } from "./model";
import type { PublicBatch } from "./publicMarket";

export function draftMarket(p: Product) {
  if (!p.url || p.origin === "Mẫu" || p.research?.sample) return;
  const { market } = identify(p.url);
  if (market === "Shopee" || market === "Lazada") return market;
}
export function draftCheck(
  p: Product,
  d: Draft,
  now: number,
  batch?: PublicBatch,
) {
  const at = slot(d)?.at ?? now;
  const ends = p.shopeeInfo?.ends;
  if (ends != null && ends <= now)
    return "Ưu đãi đã hết hạn. Cập nhật nguồn trước khi duyệt.";
  if (ends != null && ends <= at)
    return "Ưu đãi hết hạn trước hoặc đúng giờ đăng dự kiến.";
  if (!batch) return "";
  const id = identify(p.url);
  if (!id.code || id.market !== batch.market)
    return "Không xác định được đúng sản phẩm.";
  if (batch.unavailable.includes(id.code))
    return "Nguồn báo hết hàng hoặc ngừng bán.";
  const matches = batch.rows.filter(
    (row) => identify(row.p.url).key === id.key,
  );
  if (matches.length !== 1)
    return "Cần đọc lại đúng một sản phẩm khớp mã trên sàn.";
  const row = matches[0];
  if (row.p.price !== p.price)
    return (
      "Giá nguồn " +
      row.p.price.toLocaleString("vi-VN") +
      " ₫ khác giá kho. Kiểm tra phân loại, cập nhật kho và tạo lại bài nếu cần."
    );
  const until = row.publicTerms?.validUntil;
  if (until != null && until <= Math.max(now, at))
    return "Giá nguồn hết hiệu lực vào lúc duyệt hoặc đăng dự kiến.";
  return "";
}
