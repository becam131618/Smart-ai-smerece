import { scanFeeds, type Feed } from "./marketFeeds";
import { matchSavedOffer } from "./shortSource";
import { listingAddress } from "./shopeePage";
import { identify } from "./marketIdentity";
import { listingIds } from "./shopee";
import { updateIssue } from "./sourceFreshness";

export async function lookupLink(
  feed: Feed,
  link: string,
  signal: AbortSignal,
) {
  const address = listingAddress("Shopee", link);
  if (!address || feed.market !== "Shopee" || !("url" in feed))
    throw Error("Cần liên kết và nguồn URL Shopee.");
  const [scan] = await scanFeeds([feed], "shopee", signal);
  if (signal.aborted) throw Error("Đã dừng đọc danh mục.");
  if (!scan.items) throw Error(scan.warnings[0]);
  const at = Date.now();
  const code = address.short
    ? identify(matchSavedOffer(scan.items, address.url, at).url).code
    : identify(address.url).code;
  const matches = scan.items.filter((row) => identify(row.p.url).code === code);
  if (matches.length !== 1)
    throw Error(
      "Không tìm thấy đúng mã cửa hàng và sản phẩm còn hiệu lực trong danh mục.",
    );
  const row = matches[0];
  return { scan: { ...scan, items: matches }, ids: listingIds(code), at, row };
}
export type LinkLookup = Awaited<ReturnType<typeof lookupLink>>;
export function lookupIssue(result: LinkLookup, now: number) {
  if (now < result.at || now - result.at >= 300000)
    return "Đã quá thời gian xem trước. Hãy đọc lại danh mục.";
  if ((result.row.shopee?.ends ?? Infinity) <= now) return "Ưu đãi đã hết hạn.";
  return updateIssue(result.row.p, result.at, now);
}
