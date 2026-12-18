import type { Candidate } from "./discovery";
import { salesText, vietnamDay } from "./marketEvidence";
import { rateOf } from "./catalog";
import { analyzeShopee } from "./shopeeAnalysis";

type Point = { at: number; sold: number };
export type Track = Point[];
const hour = 3600000;

export function recordSales(
  track: Track = [],
  at: number,
  sold?: number,
): Track {
  if (sold == null || !Number.isSafeInteger(sold) || sold < 0) return [];
  const last = track.at(-1);
  const point = { at, sold };
  if (!last || at < last.at || last.sold > sold) return [point];
  const prior =
    vietnamDay(last.at) === vietnamDay(at) ? track.slice(0, -1) : track;
  const previous = prior.at(-1);
  if (
    previous &&
    Date.parse(vietnamDay(at)) - Date.parse(vietnamDay(previous.at)) !==
      24 * hour
  )
    return [point];
  return [...prior.slice(-2), point];
}

export function acceleration(track: Track) {
  if (track.length !== 3) return;
  const [a, b, c] = track;
  const first = (b.at - a.at) / hour,
    second = (c.at - b.at) / hour;
  if ([first, second].some((n) => n < 20 || n > 28)) return;
  const before = ((b.sold - a.sold) * 24) / first,
    now = ((c.sold - b.sold) * 24) / second;
  if (before < 5 || now - before < 5 || now < before * 1.25) return;
  return { before, now };
}

export function eligible({ rating, sales }: Candidate) {
  return (
    (rating == null || rating >= 4.5) && !(sales?.fresh && sales.delta < 0)
  );
}
export function trendRadar(rows: Candidate[], tracks?: Map<string, Track>) {
  let fresh = 0,
    stale = 0,
    early = 0,
    weekly = 0,
    excluded = 0,
    tracked = 0;
  const ranked = rows
    .flatMap((item) => {
      const { sales, p } = item;
      const track = tracks?.get(p.url);
      if (track?.length) tracked++;
      if (sales?.fresh) fresh++;
      else if (sales) stale++;
      if (!eligible(item)) {
        excluded++;
        return [];
      }
      const rate = rateOf(p);
      const fee =
        rate != null && rate > 0
          ? " · " +
            rate.toLocaleString("vi-VN") +
            "% hoa hồng" +
            (item.shopee ? " tối đa" : "")
          : " · Chưa có hoa hồng dương";
      if (sales?.qualified) {
        weekly++;
        return [
          {
            item,
            rank: analyzeShopee(item)?.priority === 3 ? 3 : 2,
            gain: sales.delta,
            reason: "Tăng theo tuần · " + salesText(sales) + fee,
          },
        ];
      }
      const pace = track && acceleration(track);
      if (!pace) return [];
      early++;
      const speed = (n: number) =>
        n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
      return [
        {
          item,
          rank: 1,
          gain: pace.now - pace.before,
          reason:
            "Tín hiệu sớm · " +
            speed(pace.before) +
            " → " +
            speed(pace.now) +
            " lượt/24 giờ ước tính" +
            fee,
        },
      ];
    })
    .sort(
      (a, b) =>
        b.rank - a.rank ||
        b.gain - a.gain ||
        (b.item.rating ?? 0) - (a.item.rating ?? 0),
    );
  return { ranked, weekly, early, fresh, stale, excluded, tracked };
}
