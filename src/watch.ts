import { loadFeeds, scanFeeds, type Market } from "./marketFeeds";
import { recordSales, trendRadar, type Track } from "./trendRadar";
import { catalogURL } from "./sheets";
import { get, set, del, update } from "idb-keyval";
import { rateOf } from "./catalog";
import { shortlist, parseRequest, type Offer } from "./discovery";
import { discover } from "./discoverySources";
import { vietnamDay } from "./marketEvidence";
import { publicHttps, type Product } from "./model";
import { identify } from "./scout";

export type WatchConfig = {
  mode: "url" | "file" | "tiki" | "feeds";
  query: string;
  url: string;
};
export type Watch = {
  config: WatchConfig;
  at: number;
  offers: Offer[];
  warnings: string[];
  added: string[];
  changed: string[];
  previous?: number;
  tracks?: Map<string, Track>;
  feedKey?: string;
  failedAt?: number;
  sources?: Partial<
    Record<
      Market,
      { url: string; snapshot?: Omit<Watch, "sources">; failed: boolean }
    >
  >;
};
const key = "smart-watch-v1";
export const loadWatch = () => get<Watch>(key);
export const clearWatch = () => del(key);
export const saveWatch = (watch: Watch) => set(key, watch);
export async function markFailed(old: Watch, failedAt: number) {
  await update<Watch | undefined>(key, (current) =>
    current?.at === old.at ? { ...current, failedAt } : current,
  );
}
export async function feedListChanged(w: Watch) {
  if (w.config.mode !== "feeds") return false;
  const market = parseRequest(w.config.query).market;
  const feeds = (await loadFeeds()).filter(
    (f) => "url" in f && (!market || market === f.market.toLowerCase()),
  );
  const current = JSON.stringify(
    feeds.map((f) => [f.market, "url" in f ? f.url : ""]).sort(),
  );
  const prior = w.sources
    ? JSON.stringify(
        Object.entries(w.sources)
          .map(([name, s]) => [name, s.url])
          .sort(),
      )
    : w.feedKey;
  return current !== prior;
}
export const watchId = (row: Offer) => identify(row.p.url).key;

export function snapshotWatch(
  config: WatchConfig,
  offers: Offer[],
  warnings: string[],
  at: number,
  old?: Watch,
): Watch {
  const unique = new Map<string, Offer>();
  for (const offer of offers) {
    const { p, shopee } = offer;
    if (
      !p.url ||
      p.origin === "Mẫu" ||
      p.research?.sample ||
      (shopee?.ends && shopee.ends <= at)
    )
      continue;
    const id = watchId(offer);
    if (!unique.has(id)) unique.set(id, { ...offer, change: undefined });
  }
  if (!unique.size)
    throw Error(
      "Không có dữ liệu hợp lệ để lập danh sách. Kiểm tra lại nguồn.",
    );
  const same =
    old &&
    old.config.mode === config.mode &&
    old.config.url === config.url &&
    (config.mode !== "tiki" || old.config.query === config.query);
  const prior = new Map((same ? old.offers : []).map((o) => [watchId(o), o]));
  const added: string[] = [],
    changed: string[] = [];
  const number = (x: number) =>
    x.toLocaleString("vi-VN", { maximumFractionDigits: 6 });
  for (const [id, row] of unique) {
    if (!same) break;
    const before = prior.get(id);
    if (!before) {
      added.push(id);
      row.change = "Mới xuất hiện so với lần quét trước";
      continue;
    }
    const notes: string[] = [];
    if (before.p.price !== row.p.price)
      notes.push(
        "Giá " + number(before.p.price) + " → " + number(row.p.price) + " ₫",
      );
    const a = rateOf(before.p),
      b = rateOf(row.p);
    const percent = (n?: number) => (n == null ? "chưa rõ" : number(n) + "%");
    if (a !== b) notes.push("Hoa hồng " + percent(a) + " → " + percent(b));
    if (before.sold != null && row.sold != null && before.sold !== row.sold)
      notes.push("Đã bán " + number(before.sold) + " → " + number(row.sold));
    if (notes.length) {
      changed.push(id);
      row.change = notes.join(" · ");
    }
  }
  const tracks = new Map<string, Track>();
  if (config.mode !== "file")
    for (const { p, sold } of unique.values()) {
      const track = recordSales(
        same ? old.tracks?.get(p.url) : undefined,
        at,
        sold,
      );
      if (track.length) tracks.set(p.url, track);
    }
  return {
    tracks,
    config,
    at,
    offers: [...unique.values()],
    warnings,
    added,
    changed,
    previous: same ? old.at : undefined,
  };
}
export function dailyPicks(w: Watch, stock: Product[], now: number) {
  const offers = w.offers.filter((o) => !o.shopee?.ends || o.shopee.ends > now);
  const rows = shortlist(offers, stock, parseRequest(w.config.query), now);
  const added = new Set(w.added),
    changed = new Set(w.changed);
  const radar = trendRadar(rows, w.tracks);
  return {
    rising: radar.ranked
      .filter(({ item }) => item.sales?.qualified && (rateOf(item.p) ?? 0) > 0)
      .map(({ item }) => item),
    today: vietnamDay(w.at) === vietnamDay(now),
    radar,
    rows,
    newRows: rows.filter((o) => added.has(watchId(o))),
    updates: rows.filter((o) => changed.has(watchId(o))),
  };
}
// Each market compares only with its last successful read of the same URL.
// Failed snapshots are retained for comparison only, never forwarded to stock.
export function combineMarkets(
  config: WatchConfig,
  scans: Awaited<ReturnType<typeof scanFeeds>>,
  urls: Map<Market, string>,
  at: number,
  old?: Watch,
): Watch {
  const sources: NonNullable<Watch["sources"]> = {};
  const next: Watch = {
    config,
    at,
    sources,
    offers: [],
    added: [],
    changed: [],
    warnings: [],
    tracks: new Map(),
  };
  for (const scan of scans) {
    const { market, items } = scan;
    const url = urls.get(market)!;
    const saved = old?.sources?.[market];
    let prior = saved?.url === url ? saved.snapshot : undefined;
    // V7.1 stored one combined snapshot with sourceId on each offer.
    if (old?.config.mode === "feeds" && !old.sources) {
      // Tracking from the URL inspector only recorded the single feed key.
      const single = old.feedKey === JSON.stringify([[market, url]]);
      const offers = old.offers.filter(
        (o) =>
          (o.sourceId === url || (!o.sourceId && single)) &&
          identify(o.p.url).market === market,
      );
      if (offers.length)
        prior = {
          config: old.config,
          at: old.at,
          offers,
          added: [],
          changed: [],
          warnings: [],
          tracks: new Map(
            offers.flatMap(({ p }) => {
              const track = old.tracks?.get(p.url);
              return track ? [[p.url, track] as const] : [];
            }),
          ),
        };
    }
    for (const warning of scan.warnings)
      next.warnings.push(market + " · " + warning);
    if (!items?.length) {
      sources[market] = { url, snapshot: prior, failed: true };
      continue;
    }
    const snapshot = snapshotWatch(config, items, [], at, prior);
    sources[market] = { url, snapshot, failed: false };
    next.offers.push(...snapshot.offers);
    next.added.push(...snapshot.added);
    next.changed.push(...snapshot.changed);
    snapshot.tracks?.forEach((track, id) => next.tracks?.set(id, track));
  }
  if (!next.offers.length)
    throw Error(next.warnings.join(" ") || "Không có sản phẩm hợp lệ.");
  return next;
}

export async function scanWatch(
  config: WatchConfig,
  signal: AbortSignal,
  old?: Watch,
  file?: File,
) {
  const q = parseRequest(config.query);
  let files: File[] = [];

  if (config.mode === "tiki") {
    if ((q.market && q.market !== "tiki") || q.minimum != null || q.salesOnly)
      throw Error("Nguồn Tiki chỉ hỗ trợ tên hàng và mức giá.");
  } else if (config.mode === "feeds") {
    const feeds = (await loadFeeds()).filter(
      (f) => "url" in f && (!q.market || f.market.toLowerCase() === q.market),
    );
    if (!feeds.length)
      throw Error(
        "Chưa có URL phù hợp. Thêm URL trong Săn hàng → Danh mục theo sàn.",
      );
    const ctrl = new AbortController();
    const cancel = () => ctrl.abort();
    signal.throwIfAborted();
    signal.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(cancel, 11000);
    try {
      const scans = await scanFeeds(feeds, q.market, ctrl.signal);
      signal.throwIfAborted();
      return combineMarkets(
        config,
        scans,
        new Map(feeds.map((f) => [f.market, "url" in f ? f.url : ""])),
        Date.now(),
        old,
      );
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
    }
  } else {
    if (config.mode === "url") {
      if (!publicHttps.safeParse(config.url).success)
        throw Error("Dùng URL HTTPS công khai.");
      const response = await fetch(catalogURL(config.url), {
        signal,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
        redirect: "follow",
      });
      if (!response.ok)
        throw Error("Không tải được nguồn. Kiểm tra URL và quyền truy cập.");
      file = new File(
        [await response.blob()],
        new URL(config.url).hostname + ".csv",
      );
    }
    if (!file || file.size > 5000000 || !/\.(csv|json)$/i.test(file.name))
      throw Error("Chọn một tệp CSV hoặc JSON tối đa 5 MB.");
    files = [file];
  }
  const report = await discover(q, files, signal, config.mode !== "tiki");
  if (signal.aborted) throw Error("Quá thời gian chờ.");
  if (report.issues.length && config.mode !== "tiki")
    throw Error(report.issues.join(" "));
  if (config.mode === "tiki" && report.issues.some((m) => m.startsWith("Tiki")))
    throw Error("Tiki chưa trả đủ kết quả. Thử lại sau.");
  return snapshotWatch(config, report.offers, report.issues, report.at, old);
}
