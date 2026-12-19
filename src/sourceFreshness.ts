import { salesSignal, vietnamDay } from "./marketEvidence";
import type { Watch } from "./watch";
import type { Product } from "./model";
import type { Offer } from "./discovery";
import { identify } from "./marketIdentity";

export function scanCurrent(w: Watch, now: number) {
  return (
    !w.failedAt && w.at <= now + 15000 && vietnamDay(w.at) === vietnamDay(now)
  );
}

export function checkPeriods(offers: Offer[], now: number) {
  let fresh = 0,
    old = 0,
    unfinished = 0,
    missing = 0,
    expired = 0;
  for (const o of offers) {
    if (o.shopee?.ends && o.shopee.ends <= now) {
      expired++;
      continue;
    }
    const signal = salesSignal(o.p.weeklySales, now);
    if (!signal) missing++;
    else if (signal.fresh) fresh++;
    else if (signal.end >= vietnamDay(now)) unfinished++;
    else old++;
  }
  return { fresh, old, unfinished, missing, expired, total: offers.length };
}

export function updateIssue(p: Product, readAt: number, now: number) {
  if (!p.sourceUpdatedAt) return "";
  const at = Date.parse(p.sourceUpdatedAt);
  if (!Number.isFinite(at) || at > readAt)
    return "Giờ cập nhật nguồn không hợp lệ hoặc sau lần đọc.";
  if (now - at > 86400000) return "Giá và hoa hồng từ nguồn đã quá 24 giờ.";
  if (p.weeklySales && vietnamDay(at) <= p.weeklySales.end)
    return "Nguồn cập nhật trước khi kỳ bán kết thúc.";
  return "";
}

export function sourceHealth(w: Watch, now: number) {
  const current = scanCurrent(w, now);
  const sources = w.sources
    ? Object.entries(w.sources).map(([name, s]) => ({
        name,
        failed: s.failed,
        snapshot: s.snapshot,
      }))
    : [
        {
          name:
            w.config.mode === "file"
              ? "Tệp đã nhập"
              : w.config.mode === "tiki"
                ? "Tiki"
                : "Danh mục",
          failed: false,
          snapshot: w,
        },
      ];
  return sources.map(({ name, failed, snapshot }) => {
    const usable = current && !failed && !!snapshot && snapshot.at === w.at;
    const offers = usable ? snapshot.offers : [];
    const periods = checkPeriods(offers, now);
    const outdated = offers.filter((o) => updateIssue(o.p, w.at, now)).length;
    const undated = offers.filter((o) => !o.p.sourceUpdatedAt).length;
    const missingRate = offers.filter((o) => o.p.feedCommission == null).length;
    const label =
      failed || w.failedAt
        ? "Chưa cập nhật"
        : !usable
          ? "Cần quét lại"
          : periods.old === periods.total
            ? "Toàn bộ kỳ bán đã cũ"
            : !periods.fresh
              ? "Chưa có kỳ bán đủ mới"
              : periods.fresh < periods.total
                ? "Một số mục cần kiểm tra"
                : "Kỳ bán còn mới";
    return {
      name,
      at: snapshot?.at,
      previous: usable ? snapshot.previous : undefined,
      usable,
      periods,
      label,
      outdated,
      undated,
      missingRate,
      attention:
        outdated > 0 ||
        !usable ||
        !periods.fresh ||
        periods.fresh !== periods.total,
    };
  });
}

// Only the successful portion of today's scan can corroborate a stock item.
export function stockLookup(w: Watch | undefined, now: number) {
  const source = new Map<string, Offer | null>();
  if (w && scanCurrent(w, now)) {
    for (const o of w.offers) {
      const id = identify(o.p.url);
      if (
        w.sources &&
        !Object.entries(w.sources).some(
          ([name, s]) =>
            name === id.market &&
            !s.failed &&
            s.snapshot?.at === w.at &&
            o.sourceId === s.url,
        )
      )
        continue;
      source.set(id.key, source.has(id.key) ? null : o);
    }
  }
  return (p: Product) => (p.url ? source.get(identify(p.url).key) : undefined);
}

export function checkStockEvidence(
  w: Watch | undefined,
  now: number,
  find = stockLookup(w, now),
) {
  return (p: Product) => {
    if (!w || !scanCurrent(w, now)) return "Cần quét nguồn thành công hôm nay.";
    const row = find(p);
    if (!row) return "Chưa đối chiếu được mã hàng trong lần quét hôm nay.";
    if (row.p.origin === "Mẫu" || row.p.research?.sample)
      return "Nguồn là dữ liệu mẫu.";
    if (row.shopee?.ends && row.shopee.ends <= now)
      return "Ưu đãi nguồn đã hết hạn.";
    const issue = updateIssue(row.p, w.at, now);
    if (issue) return issue;
    const week = row.p.weeklySales;
    const signal = salesSignal(week, now);
    if (!week || !signal?.qualified)
      return signal?.reason ?? "Nguồn thiếu số bán theo tuần.";
    if (
      week.end !== p.weeklySales?.end ||
      week.previous !== p.weeklySales.previous ||
      week.current !== p.weeklySales.current
    )
      return "Kỳ bán hoặc số bán khác dữ liệu trong kho.";
    if (p.price < row.p.price || p.price > (row.shopee?.max ?? row.p.price))
      return "Giá bán khác nguồn.";
    if (
      row.p.feedCommission != null &&
      row.p.feedCommission !== p.affiliate?.rate
    )
      return "Hoa hồng đã nhập khác tỷ lệ từ nguồn.";
    return "";
  };
}
