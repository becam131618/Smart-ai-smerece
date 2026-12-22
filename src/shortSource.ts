import type { Offer } from "./discovery";
import { parseFeed } from "./marketFeeds";
import { listingAddress, scanMarketHtml } from "./shopeePage";
import type { PublicMarket } from "./publicMarket";
import { identify } from "./marketIdentity";
import { readArchive } from "./webarchive";

export function matchShortOffer(text: string, short: string, now: number) {
  return matchSavedOffer(parseFeed("Shopee", text, now), short, now);
}
export function matchSavedOffer(items: Offer[], short: string, now: number) {
  const address = listingAddress("Shopee", short);
  if (!address?.short) throw Error("Cần liên kết rút gọn Shopee.");
  const rows = items.filter((row) => {
    const link = row.shopee?.offerLink;
    return link && listingAddress("Shopee", link)?.url === address.url;
  });
  if (rows.length !== 1)
    throw Error(
      rows.length
        ? "Nhiều sản phẩm dùng chung liên kết. Hãy đối chiếu trang gốc."
        : "Không tìm thấy liên kết này trong cột Offer Link hoặc Affiliate Link.",
    );
  if ((rows[0].shopee?.ends ?? Infinity) <= now)
    throw Error("Ưu đãi trong danh mục đã hết hạn.");
  return rows[0].p;
}

export async function archiveDetail(file: File, market: PublicMarket) {
  const result = scanMarketHtml(await readArchive(file), market);
  const address =
    result.detailAddress && listingAddress(market, result.detailAddress);
  if (!address || address.short)
    throw Error(
      "Chọn bản lưu trang chi tiết một sản phẩm, không dùng trang tìm kiếm.",
    );
  const code = identify(address.url).code;
  const row = result.rows.find((r) => r.p.code === code);
  if (!row)
    throw Error("Không có sản phẩm còn bán đủ thông tin khớp mã trang.");
  return row.p;
}
