import { del, update } from "idb-keyval";
import type { Offer } from "./discovery";
import { vietnamDay } from "./marketEvidence";
import { counterWeeks, type Ledger } from "./counterWeeks";
import { shift } from "./shopeeHistory";

const key = "smart-shopee-counter-days-v1";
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
    const prior =
      samples[id] ??
      Object.keys(days)
        .sort()
        .reverse()
        .map((d) => days[d][id])
        .find(Boolean);
    samples[id] = {
      at,
      sold,
      reset: !!samples[id]?.reset || (!!prior && prior.sold > sold),
    };
    count++;
    if (p.weeklySales) continue;
    const period = counterWeeks(days, id, day);
    if (period === "reset") resets++;
    else if (period) updates.set(offer, period);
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
