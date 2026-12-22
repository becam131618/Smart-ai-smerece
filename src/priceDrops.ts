import type { Offer } from "./discovery";
import { salesSignal, vietnamDay } from "./marketEvidence";
import { shift } from "./shopeeHistory";

export function priceDrops(rows: Offer[], now = Date.now()) {
  const today = vietnamDay(now);
  const start = shift(today, -7);
  return rows
    .flatMap(({ p, timeline, rating, publicTerms, shopee }, index) => {
      const last = timeline?.at(-1);
      const sales = salesSignal(p.weeklySales, now);
      if (
        !timeline ||
        !last ||
        last.at > now ||
        vietnamDay(last.at) !== today ||
        last.price !== p.price ||
        p.price <= 0 ||
        (rating != null && rating < 4.5) ||
        (sales?.fresh && sales.delta < 0) ||
        publicTerms?.inStock === false ||
        (publicTerms?.validUntil ?? Infinity) <= now ||
        (shopee?.ends ?? Infinity) <= now
      )
        return [];
      const days = new Map<string, number>();
      for (const point of timeline) {
        const day = vietnamDay(point.at);
        if (day >= start && day < today && point.price > 0)
          days.set(day, point.price);
      }
      const prices = [...days.values()].sort((a, b) => a - b);
      if (prices.length < 3 || p.price >= prices[0]) return [];
      const mid = Math.floor(prices.length / 2);
      const median =
        (prices[mid] + prices[Math.floor((prices.length - 1) / 2)]) / 2;
      const drop = (median - p.price) / median;
      if (drop < 0.05) return [];
      return [
        {
          index,
          median,
          count: prices.length,
          drop,
          growing: !!sales?.qualified,
        },
      ];
    })
    .sort((a, b) => Number(b.growing) - Number(a.growing) || b.drop - a.drop)
    .slice(0, 3);
}
