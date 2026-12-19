import { del, update } from "idb-keyval";
import type { Offer } from "./discovery";
import { vietnamDay } from "./marketEvidence";
import { shift, checkpoints } from "./shopeeHistory";

const key = "smart-shopee-counter-days-v1";
type Sample = { at: number; sold: number };
type Ledger = Record<string, Record<string, Sample>>;

export function captureCounters(
  old: Ledger,
  offers: Offer[],
  at: number,
  feedAt?: number,
) {
  const day = vietnamDay(at),
    cutoff = shift(day, -21);
  const days: Ledger = {};
  for (const [date, entries] of Object.entries(old)) {
    if (date >= cutoff && date <= day) days[date] = { ...entries };
  }
  const samples = (days[day] ??= {});
  const updates = new Map<
    Offer,
    { previous: number; current: number; end: string }
  >();
  let count = 0,
    resets = 0;
  for (const offer of offers) {
    const { sold, p, sourceId } = offer;
    // A saved file is a snapshot. Reopening it must never create another day.
    const source =
      sourceId === "Shopee Affiliate"
        ? "api"
        : sourceId?.startsWith("https://") && feedAt != null
          ? "feed-" + feedAt
          : undefined;
    if (
      !source ||
      !offer.shopee ||
      sold == null ||
      !/^SH-\d+-\d+$/.test(p.code)
    )
      continue;
    const id = source + ":" + p.code;
    if (samples[id]?.at > at) continue;
    samples[id] = { at, sold };
    count++;
    if (p.weeklySales) continue;
    const entries = Object.keys(days)
      .sort()
      .reverse()
      .flatMap((d) => (days[d][id] ? [days[d][id]] : []));
    for (let age = 1; age <= 7; age++) {
      const end = shift(day, -age);
      const [a, b, c] = checkpoints(end).map((d) => days[d]?.[id]);
      if (!a || !b || !c) continue;
      // Compare observations taken at similar hours. Reject any intervening reset.
      const week = 7 * 86400000;
      if (
        [b.at - a.at, c.at - b.at].some(
          (span) => Math.abs(span - week) > 2 * 3600000,
        )
      )
        continue;
      if (
        entries.some(
          (x, i) => i > 0 && x.at >= a.at && x.sold > entries[i - 1].sold,
        )
      ) {
        resets++;
        break;
      }
      updates.set(offer, {
        previous: b.sold - a.sold,
        current: c.sold - b.sold,
        end,
      });
      break;
    }
  }
  return { days, count, updates, resets };
}
export async function trackLive(offers: Offer[], at: number, feedAt?: number) {
  let result: ReturnType<typeof captureCounters> | undefined;
  await update<Ledger>(key, (old) => {
    result = captureCounters(old ?? {}, offers, at, feedAt);
    return result.days;
  });
  if (!result?.count) return;
  for (const [o, period] of result.updates) {
    o.p = { ...o.p, weeklySales: period };
    o.change = [
      o.change,
      "Ước tính từ chênh lệch bộ đếm Shopee cùng nguồn, cùng mã shop và sản phẩm.",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  return {
    count: result.count,
    matched: result.updates.size,
    resets: result.resets,
  };
}
export const clearCounters = () => del(key);
