import { acceleration } from "./trendRadar";
import { review } from "./affiliate";
import { salesSignal, salesText, vietnamDay } from "./marketEvidence";
import { product, purchase, type Product, type Data } from "./model";
import { identify } from "./scout";
import { evidence } from "./shopeeAnalysis";
import { type Watch, watchId } from "./watch";
import type { Offer } from "./discovery";

const number = (n: number) =>
  n.toLocaleString("vi-VN", { maximumFractionDigits: 6 });
export const deadline = (at: number) =>
  new Date(at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
export function stockReviews(
  stock: Product[],
  watch: Watch | undefined,
  now: number,
) {
  if (
    !watch ||
    vietnamDay(watch.at) !== vietnamDay(now) ||
    watch.at > now + 15000
  )
    return [];
  const offers = new Map(watch.offers.map((row) => [watchId(row), row]));
  const seen = new Set<string>(),
    duplicates = new Set<string>();
  for (const p of stock)
    if (p.url) {
      const id = identify(p.url).key;
      if (seen.has(id)) duplicates.add(id);
      seen.add(id);
    }
  return stock.flatMap((old) => {
    if (!old.url || old.origin === "Mẫu" || old.research?.sample) return [];
    const id = identify(old.url).key;
    const row = offers.get(id);
    if (
      !row ||
      duplicates.has(id) ||
      row.p.origin === "Mẫu" ||
      row.p.research?.sample ||
      (row.shopee?.ends && row.shopee.ends <= now) ||
      (old.shopeeInfo && old.shopeeInfo.checked > watch.at)
    )
      return [];
    const changes: string[] = [];
    const min = row.p.price,
      max = row.shopee?.max ?? min;
    if (old.price < min || old.price > max)
      changes.push(
        "Giá " +
          number(old.price) +
          " → " +
          number(min) +
          (max > min ? " – " + number(max) : "") +
          " ₫",
      );
    const rate = row.p.feedCommission;
    const rateChange = rate != null && rate !== old.feedCommission;
    if (rateChange)
      changes.push(
        "Hoa hồng nguồn " +
          (old.feedCommission == null
            ? "chưa rõ"
            : number(old.feedCommission) + "%") +
          " → " +
          number(rate) +
          "%",
      );
    const info = evidence(row, watch.at);
    const renewal = info?.ends != null && info.ends !== old.shopeeInfo?.ends;
    if (renewal)
      changes.push(
        "Hạn ưu đãi " +
          (old.shopeeInfo?.ends ? deadline(old.shopeeInfo.ends) : "chưa rõ") +
          " → " +
          deadline(info!.ends!),
      );
    if (info?.sold != null && info.sold !== old.shopeeInfo?.sold)
      changes.push(
        "Đã bán " +
          (old.shopeeInfo?.sold == null
            ? "chưa rõ"
            : number(old.shopeeInfo.sold)) +
          " → " +
          number(info.sold),
      );
    if (info?.rating != null && info.rating !== old.shopeeInfo?.rating)
      changes.push("Đánh giá mới " + number(info.rating) + "/5");
    const week = row.p.weeklySales;
    const signal = salesSignal(week, now);
    const replaceWeek =
      week &&
      signal?.fresh &&
      (!old.weeklySales ||
        week.end > old.weeklySales.end ||
        (week.end === old.weeklySales.end &&
          (week.previous !== old.weeklySales.previous ||
            week.current !== old.weeklySales.current)));
    if (replaceWeek)
      changes.push(
        signal.reason + " · " + salesText(signal) + " · kỳ đến " + week.end,
      );
    if (!changes.length) return [];
    const next: Product = {
      ...old,
      feedCommission: rate ?? old.feedCommission,
      weeklySales: replaceWeek ? week : old.weeklySales,
      shopeeInfo: info
        ? {
            ...info,
            ends: info.ends ?? old.shopeeInfo?.ends,
            sold: info.sold ?? old.shopeeInfo?.sold,
            rating: info.rating ?? old.shopeeInfo?.rating,
          }
        : old.shopeeInfo,
    };
    // Không chuyển quyền hưởng hoa hồng từ ưu đãi trước sang kỳ mới.
    const detach = !!old.affiliate && (renewal || rateChange);
    if (detach) delete next.affiliate;
    return [{ old, row, next, min, max, changes, detach }];
  });
}
export function proposedLink(
  row: Offer,
  stock: Product[],
  code: string,
  now = Date.now(),
) {
  const url = row.shopee?.offerLink;
  if (!url || row.p.feedCommission == null) return;
  return review(
    [{ code, network: "Shopee", url, rate: String(row.p.feedCommission) }],
    stock,
    now,
  )[0].product?.affiliate;
}
export function applyReview(
  data: Data,
  watch: Watch,
  code: string,
  price: number,
  attach: boolean,
  now: number,
) {
  const match = stockReviews(data.products, watch, now).find(
    (x) => x.old.code === code,
  );
  if (
    !match ||
    !Number.isSafeInteger(price) ||
    price < match.min ||
    price > match.max
  )
    throw Error("Kiểm tra lại giá và quét mới nguồn nếu hết hạn.");
  const { next, row, old } = match;
  next.price = price;
  if (attach) {
    const link = proposedLink(
      row,
      data.products.map((p) => (p === old ? next : p)),
      code,
      now,
    );
    if (!link || purchase(next, now).expired)
      throw Error("Không thể xác nhận liên kết tiếp thị.");
    next.affiliate = link;
  }
  const updated = product.parse(next);
  const invalidate =
    price !== old.price ||
    old.affiliate?.url !== updated.affiliate?.url ||
    old.shopeeInfo?.ends !== updated.shopeeInfo?.ends;
  return {
    products: data.products.map((p) => (p === old ? updated : p)),
    drafts: data.drafts.map((d) =>
      invalidate && d.code === code && d.approved
        ? { ...d, approved: false, updated: now }
        : d,
    ),
  };
}

// Tốc độ của bộ đếm theo nguồn không phải số đơn của người dùng.
export function stockSignals(
  stock: Product[],
  watch: Watch | undefined,
  now: number,
) {
  if (!watch?.tracks?.size || vietnamDay(watch.at) !== vietnamDay(now))
    return [];
  const offers = new Map(watch.offers.map((o) => [watchId(o), o]));
  return stock
    .flatMap((p) => {
      if (!p.url || p.origin === "Mẫu" || p.research?.sample) return [];
      const offer = offers.get(identify(p.url).key);
      if (!offer || (offer.shopee?.ends && offer.shopee.ends <= now)) return [];
      const pace = acceleration(watch.tracks?.get(offer.p.url) ?? []);
      return pace ? [{ p, pace }] : [];
    })
    .sort((a, b) => b.pace.now - a.pace.now);
}
