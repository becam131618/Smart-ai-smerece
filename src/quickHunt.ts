import type { RequestFilters, Signal } from "./discovery";
import { normalize } from "./model";
import type { PublicMarket } from "./publicMarket";

export const huntModes = ["Tổng hợp", "Shopee", "Lazada", "Cả hai"] as const;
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
export function targetMarkets(
  mode: HuntMode,
  q: RequestFilters,
): PublicMarket[] {
  if (mode === "Tổng hợp") return [];
  if (q.salesOnly || q.minimum != null)
    throw Error(
      "Trang công khai không đủ số bán hai tuần hoặc hoa hồng. Chọn Tổng hợp để tìm trong nguồn đã kết nối.",
    );
  const choices: PublicMarket[] =
    mode === "Cả hai" ? ["Shopee", "Lazada"] : [mode];
  const matches = choices.filter((m) => !q.market || normalize(m) === q.market);
  if (!matches.length)
    throw Error(
      "Tên sàn trong yêu cầu khác lựa chọn. Chọn lại sàn hoặc sửa yêu cầu.",
    );
  return matches;
}
export function pickTopic(q: RequestFilters, signals: Signal[]) {
  const best = signals.find((s) => q.titles.includes(s.title));
  if (!best)
    throw Error(
      "Chưa thấy chủ đề có đủ dữ liệu tăng lượt đọc. Hãy nhập tên mặt hàng để tìm trực tiếp.",
    );
  return best;
}
