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
async function readInterest(titles: string[], signal: AbortSignal) {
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

export async function discover(
  q: RequestFilters,
  catalog: string,
  signal: AbortSignal,
) {
  const issues: string[] = [];
  const sources: string[] = [];
  const offers: Offer[] = [];
  let loadedProducts = false;
  let signals: Signal[] = [];
  const useTiki = (!q.market || q.market === "tiki") && q.minimum == null;
  async function fromCatalog() {
    if (!catalog) return;
    try {
      const { items, invalid } = await fetchCatalog(catalog, signal);
      loadedProducts = true;
      offers.push(...items.map((p) => ({ p })));
      sources.push(new URL(catalog).hostname);
      if (invalid)
        issues.push("Bỏ qua " + invalid + " dòng danh mục lỗi hoặc trùng mã.");
    } catch {
      issues.push("Không tải được danh mục nhà cung cấp.");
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
  await Promise.all([fromCatalog(), publicSources()]);
  if (signal.aborted) issues.push("Đã hết thời gian chờ. Bạn có thể tìm lại.");
  return {
    q,
    offers,
    signals,
    sources,
    issues,
    at: Date.now(),
    catalog: !!catalog,
    loadedProducts,
  };
}
