import { rateOf } from "./catalog";
import type { Offer } from "./discovery";
import { salesSignal } from "./marketEvidence";
import { payout } from "./scout";

export function affiliatePicks(rows: Offer[], now = Date.now()) {
  return rows
    .flatMap(({ p, rating, shopee, publicTerms }, index) => {
      const sales = salesSignal(p.weeklySales, now);
      const rate = rateOf(p);
      if (
        !sales?.qualified ||
        !p.url ||
        p.price <= 0 ||
        p.origin === "Mẫu" ||
        p.research?.sample ||
        (rating != null && rating < 4.5) ||
        (rate != null && rate <= 0) ||
        (shopee?.ends ?? Infinity) <= now ||
        publicTerms?.inStock === false ||
        (publicTerms?.validUntil ?? Infinity) <= now
      )
        return [];
      return [
        {
          index,
          sales,
          ready: rating != null && rate != null,
          amount: payout(p),
          rating,
          rate,
        },
      ];
    })
    .sort(
      (a, b) =>
        Number(b.ready) - Number(a.ready) ||
        b.sales.delta - a.sales.delta ||
        b.amount - a.amount ||
        (b.rating ?? 0) - (a.rating ?? 0),
    )
    .slice(0, 3);
}
