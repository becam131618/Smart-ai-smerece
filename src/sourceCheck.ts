import { inspectFeed, type Feed } from "./marketFeeds";
import type { Product } from "./model";
import { identify } from "./scout";
import { snapshotWatch, type Watch } from "./watch";
import { vietnamDay } from "./marketEvidence";

export type Check = Awaited<ReturnType<typeof inspectFeed>>;
export async function checkSaved(
  feed: Feed,
  signal: AbortSignal,
): Promise<Check> {
  if ("url" in feed) return inspectFeed(feed.market, feed.url, signal);
  return { feed, items: feed.items, at: Date.now() };
}
export function summarizeSource(check: Check, stock: Product[], now: number) {
  const active = check.items.filter(
    (o) => !o.shopee?.ends || o.shopee.ends > now,
  );
  const keys = new Set(
    stock.filter((p) => p.url).map((p) => identify(p.url).key),
  );
  const outside = active.filter((o) => !keys.has(identify(o.p.url).key));
  return {
    active,
    outside,
    rates: active.filter((o) => o.p.feedCommission != null).length,
    links: active.filter((o) => o.shopee?.offerLink).length,
  };
}
export function startTracking(
  { feed, items, at }: Check,
  old: Watch | undefined,
  now: number,
) {
  const live = "url" in feed;
  if (
    vietnamDay(at) !== vietnamDay(now) ||
    vietnamDay(feed.at) !== vietnamDay(now)
  )
    throw Error(
      live ? "Kiểm tra lại URL hôm nay." : "Hãy nhập tệp mới cho hôm nay.",
    );
  const config = {
    mode: live ? ("feeds" as const) : ("file" as const),
    query: feed.market,
    url: "",
  };
  const feedKey = live ? JSON.stringify([[feed.market, feed.url]]) : undefined;
  const prior =
    old?.config.query === feed.market && old.feedKey === feedKey
      ? old
      : undefined;
  const valid = items.filter((o) => !o.shopee?.ends || o.shopee.ends > now);
  return { ...snapshotWatch(config, valid, [], at, prior), feedKey };
}
