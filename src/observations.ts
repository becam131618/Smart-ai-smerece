import { clearPrices } from "./liveHistory";
import { clearPartnerCounters } from "./partnerTracking";
import { clearCounters } from "./shopeeTracking";
import { del, update } from "idb-keyval";
import type { Offer } from "./discovery";
import { rateOf } from "./catalog";
import { identify } from "./scout";

const storageKey = "smart-finder-observations-v1";
type Observation = {
  id: string;
  at: number;
  price: number;
  rate?: number;
  sold?: number;
};
const lifetime = 30 * 86400000;
const number = (n: number) => n.toLocaleString("vi-VN");
export function observe(offers: Offer[], at: number, old: Observation[]) {
  const recent = old.filter((o) => o.at <= at && at - o.at <= lifetime);
  const seen = new Map(recent.map((o) => [o.id, o]));
  const captured = new Map<string, Observation>();
  const changes = new Map<Offer, string>();
  for (const offer of offers) {
    const { p, sold, source } = offer;
    if (!p.url || p.origin === "Mẫu" || p.research?.sample) continue;
    const id = JSON.stringify([
      offer.sourceId ?? source ?? "Tiki",
      identify(p.url).key,
      p.code,
      p.name,
      p.seller ?? p.research?.supplier,
    ]);
    if (captured.has(id)) continue;
    const rate = rateOf(p);
    const before = seen.get(id);
    captured.set(id, { id, at, price: p.price, rate, sold });
    if (!before) continue;
    const notes: string[] = [];
    if (before.price !== p.price)
      notes.push(
        "Giá " + number(before.price) + " → " + number(p.price) + " ₫",
      );
    if (rate != null && before.rate != null && before.rate !== rate)
      notes.push("Hoa hồng " + before.rate + "% → " + rate + "%");
    if (sold != null && before.sold != null && sold !== before.sold)
      notes.push("Số đã bán " + number(before.sold) + " → " + number(sold));
    if (notes.length)
      changes.set(
        offer,
        "So với " +
          new Date(before.at).toLocaleString("vi-VN") +
          " · " +
          notes.join(" · "),
      );
  }
  return {
    changes,
    history: [
      ...captured.values(),
      ...recent.filter((r) => !captured.has(r.id)),
    ].slice(0, 5500),
  };
}
export async function record(offers: Offer[], at: number) {
  let changes = new Map<Offer, string>();
  await update<Observation[]>(storageKey, (old) => {
    const result = observe(offers, at, old ?? []);
    changes = result.changes;
    return result.history;
  });
  return changes;
}
export function clearObservations() {
  return Promise.all([
    del(storageKey),
    clearPrices(),
    clearCounters(),
    clearPartnerCounters(),
  ]);
}
