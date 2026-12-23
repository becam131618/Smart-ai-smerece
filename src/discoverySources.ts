import { savePrices, type Reading } from "./liveHistory";
import { trackPartners } from "./partnerTracking";
import { identify } from "./scout";
import { trackLive } from "./shopeeTracking";
import { scanFeeds, type Feed } from "./marketFeeds";
import { weeklyOffers, type History } from "./shopeeHistory";
import {
  loadShopee,
  readShopeeFile,
  type ListingIds,
  type ShopeeAccess,
} from "./shopee";
import { record } from "./observations";
import { parseCatalog } from "./catalog";
import { z } from "zod";
import { fetchCatalog, category } from "./scout";
import {
  interest,
  type Offer,
  type RequestFilters,
  type Signal,
} from "./discovery";

async function read(url: URL, signal: AbortSignal) {
  const res = await fetch(url, {
    signal,
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    redirect: "error",
  });
  if (!res.ok) throw Error();
  return res.json();
}

const response = z.object({
  query: z.object({
    pages: z.array(
      z.object({
        title: z.string(),
        pageviews: z.record(z.string(), z.number().nullable()).optional(),
      }),
    ),
  }),
});
export async function readInterest(titles: string[], signal: AbortSignal) {
  const url = new URL("https://vi.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    origin: "*",
    format: "json",
    formatversion: "2",
    redirects: "1",
    prop: "pageviews",
    pvipdays: "18",
    titles: titles.join("|"),
  }).toString();
  const {
    query: { pages },
  } = response.parse(await read(url, signal));
  if (!pages.some((p) => p.pageviews)) throw Error();
  return pages
    .flatMap((p) => {
      const trend = p.pageviews && interest(p.title, p.pageviews, Date.now());
      return trend ? [trend] : [];
    })
    .sort((a, b) => b.growth - a.growth || b.now - a.now);
}

const count = z.number().int().nonnegative();
const listing = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  price: z.number().int().positive(),
  url_path: z.string(),
  thumbnail_url: z
    .string()
    .max(4096)
    .pipe(
      z.url({
        protocol: /^https$/,
        hostname: /(^|\.)tikicdn\.com$/i,
      }),
    ),
  quantity_sold: z.object({ value: count }).nullish(),
  rating_average: z.number().min(0).max(5).nullish(),
  review_count: count.nullish(),
});
export function parseTiki(json: unknown): Offer[] {
  const { data } = z.object({ data: z.array(z.unknown()) }).parse(json);
  const offers: Offer[] = [];
  for (const row of data) {
    const item = listing.safeParse(row);
    if (!item.success) continue;
    const {
      id,
      name,
      url_path,
      price,
      thumbnail_url,
      quantity_sold,
      rating_average,
      review_count,
    } = item.data;
    let url: URL;
    try {
      url = new URL(url_path, "https://tiki.vn/");
    } catch {
      continue;
    }
    if (
      url.origin !== "https://tiki.vn" ||
      url.username ||
      url.password ||
      !url.pathname.endsWith("-p" + id + ".html") ||
      new URL(thumbnail_url).username ||
      new URL(thumbnail_url).password
    )
      continue;
    const spid = url.searchParams.get("spid");
    url.search = "";
    url.hash = "";
    if (spid && /^\d+$/.test(spid)) url.searchParams.set("spid", spid);
    offers.push({
      p: {
        name,
        price,
        url: url.href,
        photo: thumbnail_url,
        code: "TK-" + id,
        category: category(name) ?? "Chưa phân nhóm",
        origin: "Danh mục",
      },
      sold: quantity_sold?.value,
      rating: rating_average ?? undefined,
      reviews: review_count ?? undefined,
    });
  }
  if (data.length && !offers.length) throw Error();
  return offers;
}

async function tiki(term: string, signal: AbortSignal) {
  const url = new URL("https://tiki.vn/api/v2/products");
  url.search = new URLSearchParams({
    limit: "24",
    sort: "top_seller",
    ...(term ? { q: term } : { category: "1882" }),
  }).toString();
  return parseTiki(await read(url, signal));
}

// Resolve conflicts before applying price or commission filters. A stale copy
// must not reappear simply because the fresh price exceeds the user's budget.
export function uniqueShopee(offers: Offer[]) {
  const byListing = new Map<string, Offer>();
  for (const row of offers) {
    const id = identify(row.p.url);
    if (id.market !== "Shopee" || !id.code) continue;
    const before = byListing.get(id.code);
    if (!before || row.sourceId === "Shopee Affiliate")
      byListing.set(id.code, row);
  }
  return [...byListing.values()];
}
export async function discover(
  q: RequestFilters,
  catalogs: (string | File)[],
  signal: AbortSignal,
  localOnly = false,
  access?: ShopeeAccess,
  history?: History,
  connected: Feed[] = [],
  shopeeOnly = false,
  trial?: Awaited<ReturnType<typeof import("./publicMarket").readTrial>>,
  exact?: ListingIds,
  prepared?: ReturnType<typeof scanFeeds>,
) {
  const code = exact ? "SH-" + exact.shopId + "-" + exact.itemId : undefined;
  if (exact) {
    shopeeOnly = true;

    if (access || catalogs.length) connected = [];
    if (access) catalogs = [];
  }
  if (shopeeOnly) {
    if (q.market && q.market !== "shopee")
      throw Error("Hãy bỏ tên sàn khác khi săn riêng Shopee.");
    q = { ...q, market: "shopee" };
    if (!exact) catalogs = [];
  }
  const issues: string[] = [];
  const sources: string[] = [];
  const offers: Offer[] = [];
  let loadedProducts = false;
  let signals: Signal[] = [];
  const useTiki =
    (!q.market || q.market === "tiki") && q.minimum == null && !q.salesOnly;
  let shopeeStatus = "";
  const shopee: Offer[] = [];
  async function fromShopee() {
    if (!access || localOnly || (q.market && q.market !== "shopee")) return;
    try {
      const { rows, invalid } = await loadShopee(
        exact ?? q.term,
        access,
        signal,
      );
      loadedProducts = true;
      shopeeStatus = "Đã đọc API Shopee · " + rows.length + " mục hợp lệ";
      sources.push(shopeeStatus);
      shopee.push(
        ...rows.map((row) => ({
          ...row,
          source: "Shopee Affiliate · API",
          sourceId: "Shopee Affiliate",
        })),
      );
      if (invalid)
        issues.push(
          "Shopee · Bỏ " +
            invalid +
            " mục trùng, ngoài kỳ hoặc thiếu dữ liệu hợp lệ.",
        );
    } catch (error) {
      shopeeStatus =
        error instanceof Error ? error.message : "Chưa đọc được Shopee.";
      issues.push(shopeeStatus);
    }
  }
  async function fromCatalog(catalog: string | File, i: number) {
    const label =
      typeof catalog === "string" ? new URL(catalog).hostname : catalog.name;
    const source = i + 1 + ". " + label;
    try {
      if (
        typeof catalog !== "string" &&
        /\.(?:webarchive|html?)$/i.test(catalog.name)
      ) {
        const { scanShopeePage } = await import("./shopeePage");
        const page = await scanShopeePage(catalog);
        return {
          source: "Trang Shopee · " + source,
          items: page.rows.map((row) => ({
            ...row,
            source: "Trang Shopee · " + source,
          })),
          warnings: [
            ...(page.invalid
              ? ["Bỏ " + page.invalid + " mục trùng hoặc chưa rõ thông tin."]
              : []),
            ...(page.unavailable.length
              ? [
                  "Nguồn báo ngừng bán hoặc hết hàng · " +
                    page.unavailable.length,
                ]
              : []),
          ],
        };
      }
      const text = typeof catalog === "string" ? null : await catalog.text();
      if (text !== null) {
        const shopeeFile = readShopeeFile(text);
        if (shopeeFile) {
          return {
            source,
            items: shopeeFile.rows.map((row) => ({
              ...row,
              source: "Tệp Shopee · " + source,
            })),
            warnings: shopeeFile.invalid
              ? [
                  "Bỏ " +
                    shopeeFile.invalid +
                    " dòng trùng, ngoài kỳ hoặc thiếu dữ liệu hợp lệ.",
                ]
              : [],
          };
        }
      }
      const { items, invalid } =
        typeof catalog === "string"
          ? await fetchCatalog(catalog, signal)
          : parseCatalog(text!);
      const usable = items.filter(
        (p) => p.origin !== "Mẫu" && !p.research?.sample && p.url,
      );
      const omitted = items.length - usable.length;
      const warnings: string[] = [];
      if (invalid) warnings.push(invalid + " dòng lỗi hoặc trùng mã");
      if (omitted) warnings.push(omitted + " dòng mẫu hoặc thiếu liên kết");
      return {
        source,
        items: usable.map((p) => ({
          p,
          source,
          sourceId: typeof catalog === "string" ? catalog : undefined,
        })),
        warnings,
      };
    } catch (err) {
      if (
        typeof catalog !== "string" &&
        /\.(?:webarchive|html?)$/i.test(catalog.name)
      )
        return {
          source,
          items: null,
          warnings: [
            err instanceof Error && err.constructor === Error
              ? err.message
              : "Không đọc được trang Shopee.",
          ],
        };
      return {
        source,
        items: null,
        warnings: [
          "Không đọc được danh mục. Kiểm tra kết nối, định dạng và quyền truy cập.",
        ],
      };
    }
  }
  async function publicSources() {
    try {
      signals = await readInterest(q.titles, signal);
      sources.push("Wikipedia tiếng Việt");
    } catch {
      issues.push("Không đọc được lượt xem theo chủ đề.");
    }
    if (!useTiki || signal.aborted) return;
    const terms = q.term
      ? [q.term]
      : signals.length
        ? signals.slice(0, 2).map((s) => s.title)
        : [""];
    const results = await Promise.allSettled(
      terms.map((term) => tiki(term, signal)),
    );
    for (const res of results)
      if (res.status === "fulfilled") offers.push(...res.value);
    const readTerms = terms.filter((_, i) => results[i].status === "fulfilled");
    if (readTerms.length) {
      loadedProducts = true;
      sources.push("Tiki · " + (readTerms.join(", ") || "Điện gia dụng"));
    }
    if (results.some((r) => r.status === "rejected"))
      issues.push("Tiki chưa trả đủ kết quả. Trình duyệt có thể bị chặn.");
  }
  const [feeds, marketFeeds] = await Promise.all([
    prepared ?? scanFeeds(connected, q.market, signal),
    Promise.all(catalogs.map(fromCatalog)),
    localOnly || shopeeOnly || q.salesOnly ? null : publicSources(),
    fromShopee(),
  ]);
  const readings: Reading[] = shopee.map((offer) => ({ offer, source: "api" }));
  const supplied: Offer[] = [];
  for (const feed of [...marketFeeds, ...feeds]) {
    if (feed.items) {
      loadedProducts = true;
      supplied.push(
        ...feed.items.filter((o) => !code || identify(o.p.url).code === code),
      );
      sources.push(feed.source);
    }
    for (const warning of feed.warnings)
      issues.push(feed.source + " · " + warning);
  }
  for (const feed of feeds)
    if (feed.live && feed.items) {
      for (const offer of feed.items)
        if (!code || identify(offer.p.url).code === code)
          readings.push({ offer, source: feed.savedAt });
    }
  if (signal.aborted) issues.push("Đã hết thời gian chờ. Bạn có thể tìm lại.");
  if (trial) issues.push(...trial.warnings);
  for (const batch of trial?.batches ?? []) {
    loadedProducts = true;
    sources.push(
      batch.source + " · " + batch.rows.length + " sản phẩm đọc được",
    );
    if (batch.invalid) issues.push(batch.market + " · " + batch.diagnostic);
    if (batch.unavailable.length)
      issues.push(
        batch.market +
          " · Nguồn báo hết hàng hoặc ngừng bán · " +
          batch.unavailable.length,
      );
    supplied.push(
      ...batch.rows.map((row) => {
        const offer = { ...row, source: batch.source };
        if (batch.live) readings.push({ offer, source: "public" });
        return offer;
      }),
    );
    if (batch.invalid)
      issues.push(
        batch.market +
          " · Bỏ " +
          batch.invalid +
          " mục trùng hoặc thiếu dữ liệu.",
      );
  }
  const results = [...shopee, ...supplied, ...offers];
  if (code) {
    sources.unshift(
      "Tra đúng mã " +
        code +
        " · " +
        (access
          ? "API Shopee"
          : catalogs.length
            ? "Tệp trên thiết bị"
            : "Danh mục Shopee"),
    );
    if (loadedProducts && !results.length)
      issues.push(
        "Không có sản phẩm hợp lệ khớp cả mã cửa hàng và mã sản phẩm trong nguồn này.",
      );
  }
  const at = Date.now();
  if (!localOnly && results.length && !signal.aborted) {
    try {
      const changes = await record(results, at);
      for (const offer of results) offer.change = changes.get(offer);
    } catch {
      issues.push("Không thể lưu mốc so sánh trên thiết bị này.");
    }
  }
  let priceCount = 0;
  if (!signal.aborted && readings.length) {
    try {
      priceCount = await savePrices(readings, at);
    } catch {
      issues.push("Không lưu được lịch sử giá trên thiết bị.");
    }
  }
  let partnerTracking;
  if (!signal.aborted) {
    try {
      partnerTracking = await trackPartners(feeds, at);
    } catch {
      issues.push("Không lưu được mốc Lazada hoặc TikTok Shop trên thiết bị.");
    }
  }
  let tracking;
  if (
    !signal.aborted &&
    results.some(
      (o) =>
        o.shopee &&
        o.sold != null &&
        (o.sourceId === "Shopee Affiliate" ||
          o.sourceId?.startsWith("https://")),
    )
  ) {
    try {
      tracking = await trackLive(
        readings.filter((r) => r.source !== "public").map((r) => r.offer),
        at,
        connected.find((f) => f.market === "Shopee" && "url" in f)?.at,
      );
    } catch {
      issues.push("Không lưu được mốc bán hàng tự động trên thiết bị.");
    }
  }
  // Only live listings supersede older prices before the budget filter.
  const live = new Map<string, Offer>();
  for (const row of [...supplied, ...shopee]) {
    if (
      !shopeeOnly &&
      row.sourceId !== "Shopee Affiliate" &&
      !row.sourceId?.startsWith("https://")
    )
      continue;
    const id = identify(row.p.url);
    if (id.market === "Shopee" && id.code) live.set(id.key, row);
  }
  const useHistory = !exact && history && (!q.market || q.market === "shopee");
  if (useHistory) {
    const saved = weeklyOffers(history, at);
    if (saved.stale) issues.push("Mốc Shopee đã cũ. Hãy cập nhật để tìm lại.");
    else {
      loadedProducts = true;
      sources.push("Tệp Shopee đã lưu · " + history.latest);
      if (saved.missing || saved.reset || saved.expired)
        issues.push(
          "Mốc Shopee · " +
            saved.missing +
            " thiếu dữ liệu · " +
            saved.reset +
            " có tổng giảm · " +
            saved.expired +
            " hết hạn.",
        );
      // Live prices and links win. Attach only completed weeks from the same shop and item.
      const older = [];
      for (const item of saved.offers) {
        const fresh = live.get(identify(item.p.url).key);
        if (!fresh) older.push(item);
        else if (
          !fresh.p.weeklySales &&
          item.p.weeklySales &&
          (fresh.sold == null || fresh.sold >= item.sold!)
        ) {
          fresh.p = { ...fresh.p, weeklySales: item.p.weeklySales };
          fresh.change = [
            fresh.change,
            "Số bán theo tuần từ tệp Shopee đã lưu",
            item.change,
          ]
            .filter(Boolean)
            .join(" · ");
        }
      }
      results.splice(shopeeOnly ? results.length : shopee.length, 0, ...older);
    }
  }
  if (
    shopeeOnly &&
    !access &&
    !connected.some((f) => f.market === "Shopee") &&
    !history &&
    !exact
  )
    issues.push(
      "Chưa có nguồn Shopee. Chọn tệp hoặc URL danh mục được cấp quyền để bắt đầu.",
    );
  const current = live.size
    ? results.filter((row) => {
        const fresh = live.get(identify(row.p.url).key);
        return !fresh || fresh === row;
      })
    : results;
  return {
    q,
    shopeeOnly,
    exactCode: code,
    priceCount,
    scans: localOnly && connected.length ? feeds : undefined,
    tracking,
    partnerTracking,
    offers: shopeeOnly ? uniqueShopee(current) : current,
    signals,
    shopeeStatus,
    localOnly,
    sources,
    issues,
    at,
    unavailable: trial?.batches.flatMap((batch) => batch.unavailable) ?? [],
    publicOffers: trial?.batches.flatMap((b) => b.rows) ?? [],
    publicPages: [...new Set(trial?.batches.map((b) => b.market))],
    publicMarket: trial
      ? [...new Set(trial.batches.map((b) => b.market))].join(" và ")
      : undefined,
    catalog:
      !!trial || marketFeeds.length > 0 || catalogs.length > 0 || !!useHistory,
    loadedProducts,
  };
}
