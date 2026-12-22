import type { Offer } from "./discovery";
import type { Feed } from "./marketFeeds";
import { salesSignal } from "./marketEvidence";
import { identify } from "./marketIdentity";
import { normalize } from "./model";
import { weeklyOffers, type History } from "./shopeeHistory";

// Match listings only. Never carry a partner's price, URL or commission into a public result.
export function publicEvidence(
  feeds: Feed[],
  history: History | undefined,
  at: number,
) {
  const index = new Map<
    string,
    { item: Offer; label: string; conflict: boolean; note?: string }
  >();
  function add(item: Offer, market: string, label: string, note?: string) {
    const { p, shopee } = item;
    const period = p.weeklySales;
    if (
      !period ||
      !salesSignal(period, at)?.fresh ||
      p.origin === "Mẫu" ||
      p.research?.sample ||
      (shopee?.ends != null && shopee.ends <= at)
    )
      return;
    const id = identify(p.url);
    if (!id.code || id.market !== market) return;
    const old = index.get(id.key);
    const prior = old?.item.p.weeklySales;
    if (old && prior && prior.end >= period.end) {
      if (
        prior.end === period.end &&
        (prior.current !== period.current || prior.previous !== period.previous)
      )
        old.conflict = true;
      return;
    }
    index.set(id.key, { item, label, conflict: false, note });
  }
  for (const f of feeds)
    if (
      "items" in f &&
      f.at <= at &&
      (f.market === "Shopee" || f.market === "Lazada")
    )
      for (const item of f.items)
        add(item, f.market, "Tệp " + f.market + " đã lưu");
  if (history)
    for (const item of weeklyOffers(history, at).offers)
      add(item, "Shopee", "Ba mốc tổng bán Shopee đã lưu", item.change);
  return (row: Offer): Offer => {
    const { p } = row;
    const match = index.get(identify(p.url).key);
    if (!match || p.weeklySales) return row;
    if (match.conflict)
      return {
        ...row,
        change: "Số bán cùng kỳ không khớp giữa các tệp. Đã bỏ qua số liệu.",
      };
    const { seller, weeklySales } = match.item.p;
    if (seller && p.seller && normalize(seller) !== normalize(p.seller))
      return row;
    return {
      ...row,
      p: { ...p, weeklySales },
      salesSource: match.label,
      change: [row.change, match.note].filter(Boolean).join(" · ") || undefined,
    };
  };
}
