import { del, update } from "idb-keyval";
import { counterWeeks, type Ledger } from "./counterWeeks";
import { vietnamDay } from "./marketEvidence";
import { identify } from "./marketIdentity";
import { shift } from "./shopeeHistory";
import type { Offer } from "./discovery";
import type { scanFeeds } from "./marketFeeds";

type Scans = Awaited<ReturnType<typeof scanFeeds>>;
const key = "smart-partner-counter-days-v1";
export const clearPartnerCounters = () => del(key);

export function partnerSamples(scans: Scans) {
  return scans.flatMap((scan) => {
    if (
      !scan.live ||
      (scan.market !== "TikTok Shop" && scan.market !== "Lazada")
    )
      return [];
    return (scan.items ?? []).flatMap((o) => {
      if (o.sold == null || !o.p.sourceUpdatedAt || o.p.weeklySales) return [];
      const listing = identify(o.p.url);
      if (!listing.code || listing.market !== scan.market) return [];
      // A replaced feed, new SKU or different listing starts its own series.
      const id = JSON.stringify([
        scan.market,
        scan.savedAt,
        listing.code,
        o.p.code,
        o.p.seller,
      ]);
      return [
        {
          id,
          offer: o,
          at: Date.parse(o.p.sourceUpdatedAt),
          sold: o.sold,
          market: scan.market,
        },
      ];
    });
  });
}

export function capturePartners(
  old: Ledger,
  samples: ReturnType<typeof partnerSamples>,
  now: number,
) {
  const today = vietnamDay(now),
    cutoff = shift(today, -21);
  const days: Ledger = {};
  for (const [date, rows] of Object.entries(old))
    if (date >= cutoff && date <= today) days[date] = { ...rows };
  const updates = new Map<
    Offer,
    { previous: number; current: number; end: string }
  >();
  let added = 0,
    skipped = 0,
    resets = 0;
  for (const { id, offer, at, sold } of samples) {
    if (!Number.isFinite(at) || at > now || now - at > 86400000) {
      skipped++;
      continue;
    }
    const day = vietnamDay(at);
    const rows = (days[day] ??= {});
    const prev = rows[id];
    if (
      (days[today]?.[id]?.at ?? 0) > at ||
      (prev && (prev.at > at || (prev.at === at && prev.sold !== sold)))
    ) {
      skipped++;
      continue;
    }
    if (!prev || at > prev.at) {
      const prior =
        prev ??
        Object.keys(days)
          .sort()
          .reverse()
          .map((d) => days[d][id])
          .find(Boolean);
      rows[id] = {
        at,
        sold,
        reset: !!prev?.reset || (!!prior && prior.sold > sold),
      };
      added++;
    }
    const period = counterWeeks(days, id, today);
    if (period === "reset") resets++;
    else if (period) updates.set(offer, period);
  }
  return { days, updates, added, skipped, resets };
}

export async function trackPartners(scans: Scans, now: number) {
  const samples = partnerSamples(scans);
  if (!samples.length) return;
  let result: ReturnType<typeof capturePartners> | undefined;
  await update<Ledger>(key, (old) => {
    result = capturePartners(old ?? {}, samples, now);
    return result.days;
  });
  if (!result) return;
  for (const [offer, period] of result.updates) {
    offer.p = { ...offer.p, weeklySales: period };
    offer.change = [
      offer.change,
      "Ước tính từ tổng bán tích lũy cùng nguồn, sản phẩm và mã hàng.",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  return {
    markets: [...new Set(samples.map((s) => s.market))].join(", "),
    added: result.added,
    skipped: result.skipped,
    resets: result.resets,
    matched: result.updates.size,
  };
}
