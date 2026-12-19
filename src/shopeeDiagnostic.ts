import { scanFeeds, type Feed } from "./marketFeeds";
import { loadShopee, type ShopeeAccess } from "./shopee";
import { updateIssue } from "./sourceFreshness";
import type { Offer } from "./discovery";

export function summarizeCheck(rows: Offer[], at: number, now: number) {
  const rates = rows.filter((o) => (o.p.feedCommission ?? 0) > 0).length;
  const outdated = rows.filter((o) => updateIssue(o.p, at, now)).length;
  const unknown = rows.filter((o) => !o.p.sourceUpdatedAt).length;
  return [
    rows.length + " sản phẩm hợp lệ",
    rates + " có hoa hồng dương",
    outdated && outdated + " sai mốc hoặc quá 24 giờ",
    unknown && unknown + " chưa rõ giờ nguồn cập nhật",
  ]
    .filter(Boolean)
    .join(" · ");
}

export async function checkShopee(
  source: Feed | ShopeeAccess,
  signal: AbortSignal,
) {
  if ("token" in source) {
    const { rows, invalid } = await loadShopee("", source, signal, true);
    const now = Date.now();
    return {
      ok: !!rows.length,
      text: rows.length
        ? "Đã đọc API Shopee · " + summarizeCheck(rows, now, now)
        : invalid
          ? "API trả sản phẩm thiếu dữ liệu hợp lệ hoặc ngoài kỳ."
          : "API trả danh sách trống. Chưa kiểm chứng được sản phẩm.",
    };
  }
  const [scan] = await scanFeeds([source], "shopee", signal);
  if (!scan?.items)
    throw Error(
      "Không đọc được danh mục Shopee. Kiểm tra quyền đọc và định dạng nguồn.",
    );
  const now = Date.now();
  return {
    ok: !!scan.items.length,
    text: [
      scan.source,
      summarizeCheck(scan.items, scan.live ? now : scan.savedAt, now),
      ...scan.warnings,
    ].join(" · "),
  };
}
