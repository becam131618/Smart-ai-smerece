import { slot } from "./campaign";
import { identify } from "./marketIdentity";
import type { Product, Draft, ScheduleCheck } from "./model";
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
  const reason = offerIssue(p, now, at);
  if (reason || !batch) return reason;
  try {
    return priceIssue(p, now, at, sourceFacts(p, batch, now, false));
  } catch (e) {
    return (e as Error).message;
  }
}
export function offerIssue(p: Product, now: number, at: number) {
  const ends = p.shopeeInfo?.ends;
  if (ends != null && ends <= now)
    return "Ưu đãi đã hết hạn. Cập nhật nguồn trước khi duyệt.";
  if (ends != null && ends <= at)
    return "Ưu đãi hết hạn trước hoặc đúng giờ đăng dự kiến.";
  return "";
}
export function sourceFacts(
  p: Product,
  batch: PublicBatch,
  checked: number,
  archive: boolean,
): ScheduleCheck {
  const base = { code: p.code, url: p.url, checked, archive };
  const id = identify(p.url);
  if (!id.code || id.market !== batch.market)
    throw Error("Không xác định được đúng sản phẩm.");
  if (batch.unavailable.includes(id.code)) return { ...base, stock: "out" };
  const matches = batch.rows.filter(
    (row) => identify(row.p.url).key === id.key,
  );
  if (matches.length !== 1)
    throw Error("Cần đọc lại đúng một sản phẩm khớp mã trên sàn.");
  const row = matches[0];
  return {
    ...base,
    stock: row.publicTerms?.inStock ? "in" : "unknown",
    price: row.p.price,
    until: row.publicTerms?.validUntil,
  };
}
export function priceIssue(
  p: Product,
  now: number,
  at: number,
  check: ScheduleCheck,
) {
  if (check.stock === "out") return "Nguồn báo hết hàng hoặc ngừng bán.";
  if (check.price === undefined) return "Cần kiểm tra lại giá nguồn.";
  if (check.price !== p.price)
    return (
      "Giá nguồn " +
      check.price.toLocaleString("vi-VN") +
      " ₫ khác giá kho. Kiểm tra phân loại, cập nhật kho và tạo lại bài nếu cần."
    );
  const until = check.until;
  if (until != null && until <= Math.max(now, at))
    return "Giá nguồn hết hiệu lực vào lúc duyệt hoặc đăng dự kiến.";
  return "";
}
