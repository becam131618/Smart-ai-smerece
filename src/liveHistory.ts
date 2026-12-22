import { del, update } from "idb-keyval";
import type { Offer } from "./discovery";
import { identify } from "./marketIdentity";
import { vietnamDay } from "./marketEvidence";
import { shift } from "./shopeeHistory";

const key = "smart-live-prices-v1";
export type Point = { at: number; price: number; sold?: number };
type History = Record<string, Point[]>;
export type Reading = { offer: Offer; source: "api" | "public" | number };

export function capturePrices(old: History, readings: Reading[], now: number) {
  const cutoff = shift(vietnamDay(now), -20);
  const history: History = {};
  for (const [id, points] of Object.entries(old)) {
    const recent = points.filter((x) => vietnamDay(x.at) >= cutoff);
    if (recent.length) history[id] = recent;
  }
  const recorded = new Map<Offer, Point[]>();
  for (const { offer, source } of readings) {
    const { p, sold } = offer;
    if (!p.url || p.origin === "Mẫu" || p.research?.sample) continue;
    const listing = identify(p.url);
    if (
      !listing.code ||
      !["Shopee", "Lazada", "TikTok Shop"].includes(listing.market)
    )
      continue;
    if (source === "api" && listing.market !== "Shopee") continue;
    const feed = typeof source === "number";
    const id = JSON.stringify([
      source,
      listing.market,
      listing.code,
      feed ? p.code : "",
    ]);
    const at = feed && p.sourceUpdatedAt ? Date.parse(p.sourceUpdatedAt) : now;
    if (!Number.isFinite(at) || at > now || now - at > 86400000) continue;
    const prior = history[id] ?? [];
    const last = prior.at(-1);
    if (last && last.at >= at) {
      if (last.at === at && last.price === p.price && last.sold === sold)
        recorded.set(offer, prior);
      continue;
    }
    const points =
      last && vietnamDay(last.at) === vietnamDay(at)
        ? prior.slice(0, -1)
        : [...prior];
    points.push({ at, price: p.price, sold });
    history[id] = points;
    recorded.set(offer, points);
  }
  // Limit the number of listings kept across repeated searches.
  const ids = Object.keys(history);
  if (ids.length > 5500) {
    ids.sort((a, b) => history[b].at(-1)!.at - history[a].at(-1)!.at);
    for (const id of ids.slice(5500)) delete history[id];
  }
  return { history, recorded };
}
export async function savePrices(readings: Reading[], now: number) {
  if (!readings.length) return 0;
  let recorded = new Map<Offer, Point[]>();
  await update<History>(key, (old) => {
    const result = capturePrices(old ?? {}, readings, now);
    recorded = result.recorded;
    return result.history;
  });
  for (const [offer, points] of recorded) offer.timeline = points;
  return recorded.size;
}
export const clearPrices = () => del(key);
