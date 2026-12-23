import type { Feed } from "./marketFeeds";
import type { RequestFilters, Signal } from "./discovery";
import { normalize } from "./model";
import type { PublicMarket } from "./publicMarket";

export const huntModes = [
  "Tổng hợp",
  "Shopee",
  "Lazada",
  "Cả hai",
  "TikTok Shop",
  "Droppii",
] as const;
export type HuntMode = (typeof huntModes)[number];
const key = "smart-hunt-mode-v1";
export function savedHuntMode(): HuntMode {
  try {
    return (
      huntModes.find((mode) => mode === localStorage.getItem(key)) ??
      huntModes[0]
    );
  } catch {
    return huntModes[0];
  }
}
export function rememberMode(mode: HuntMode) {
  try {
    localStorage.setItem(key, mode);
    return true;
  } catch {
    return false;
  }
}
export function catalogOnly(mode: HuntMode): mode is "TikTok Shop" | "Droppii" {
  return mode === "TikTok Shop" || mode === "Droppii";
}

export function automaticMode(
  mode: HuntMode,
  feeds: Feed[],
  otherSources: boolean,
): HuntMode {
  if (mode !== "Tổng hợp" || otherSources || feeds.length) return mode;
  return "Cả hai";
}

// Only the explicit Shopee tab opts into private search. Public imports
// and comparisons remain independent of the paired session.
export function primaryRoute(mode: HuntMode, paired: boolean, growth: boolean) {
  if (catalogOnly(mode)) return "feeds";
  if (mode === "Tổng hợp") return undefined;
  if (mode === "Shopee" && (paired || growth)) return "shopee";
  return "saved";
}

// Only route a named, public keyword search when there is no configured
// source to preserve. Sales and commission require evidence from a feed.
export function namedPublicMarket(q: RequestFilters, feeds: Feed[]) {
  if (
    !q.term ||
    q.salesOnly ||
    q.minimum != null ||
    feeds.some((f) => normalize(f.market) === q.market) ||
    /\b(shopee|lazada|tiki|tik\s?tok|droppii)\b/i.test(q.term)
  )
    return;
  return (["Shopee", "Lazada"] as const).find((m) => normalize(m) === q.market);
}

export function planQuick(mode: HuntMode, q: RequestFilters, feeds: Feed[]) {
  const choices: PublicMarket[] =
    mode === "Tổng hợp" || catalogOnly(mode)
      ? []
      : mode === "Cả hai"
        ? ["Shopee", "Lazada"]
        : [mode];
  const markets = choices.filter((m) => !q.market || normalize(m) === q.market);
  if (choices.length && !markets.length)
    throw Error(
      "Tên sàn trong yêu cầu khác lựa chọn. Chọn lại sàn hoặc sửa yêu cầu.",
    );
  const selected = feeds.filter((f) => markets.some((m) => m === f.market));
  const needsFeed = q.salesOnly || q.minimum != null;
  if (markets.length && needsFeed && !selected.length)
    throw Error(
      "Cần danh mục có số bán hai tuần hoặc hoa hồng. Hãy thêm nguồn của sàn đã chọn.",
    );
  const direct = selected.length > 0 && (!q.term || needsFeed);
  return { markets, selected, direct };
}
export function pickTopic(q: RequestFilters, signals: Signal[]) {
  return leadingTopics(q, signals)[0];
}
export function leadingTopics(q: RequestFilters, signals: Signal[]) {
  const ranked = signals
    .filter((s) => q.titles.includes(s.title))
    .sort((a, b) => b.growth - a.growth || b.now - a.now);
  if (!ranked.length)
    throw Error(
      "Chưa thấy chủ đề có đủ dữ liệu tăng lượt đọc. Hãy nhập tên mặt hàng để tìm trực tiếp.",
    );
  return ranked
    .filter((s, i) => ranked.findIndex((x) => x.title === s.title) === i)
    .slice(0, 3);
}

// Sales comparisons and commission thresholds require catalog evidence.
export function publicTargets(
  plan: ReturnType<typeof planQuick>,
  q: RequestFilters,
) {
  if (q.salesOnly || q.minimum != null) return [];
  if (!plan.direct) return plan.markets;
  return plan.markets.filter((m) => !plan.selected.some((f) => f.market === m));
}

// A successfully read page, even with no stock, takes precedence over a file.
export function remainingFeeds(
  plan: ReturnType<typeof planQuick>,
  pages: { market: PublicMarket }[],
) {
  return plan.selected.filter(
    (f) => !pages.some((page) => page.market === f.market),
  );
}
