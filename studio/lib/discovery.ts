import {
  searchUrl,
  publicItem,
  readBounded,
  readHtml,
  listings,
} from "./public-listings.ts";
import { z } from "zod";
export const request = z.object({
  market: z.enum(["Shopee", "Tiki", "Shopee công khai", "Lazada"]),
  keyword: z
    .string()
    .trim()
    .max(100)
    .regex(/^[\p{L}\p{M}\p{N} .,+()-]*$/u),
  ceiling: z
    .string()
    .regex(/^\d{0,12}$/)
    .refine((v) => !v || Number(v) > 0),
});
type Request = z.infer<typeof request>;
type Candidate = {
  name: string;
  link: string;
  image: string;
  supplier: string;
  price: string;
  sold: number | null;
  rating: number | null;
  code: string;
};
export type Report = Request & { at: string; items: Candidate[] };
const scalar = z
  .union([z.number(), z.string().regex(/^\d+(\.\d+)?$/)])
  .transform(Number);
const id = z
  .union([z.number().int().positive(), z.string().regex(/^[1-9]\d{0,18}$/)])
  .transform(String);
const title = z.string().trim().min(1).max(160);
const tiki = z.object({
  id,
  name: title,
  url_path: z.string().max(2000),
  thumbnail_url: z.string(),
  price: scalar,
  quantity_sold: z.object({ value: scalar }).nullish(),
  rating_average: scalar.nullish(),
  seller_name: title.nullish(),
});
const shopee = z.object({
  itemId: id,
  shopId: id,
  shopName: title,
  productName: title,
  imageUrl: z.string(),
  priceMin: scalar,
  sales: scalar.nullish(),
  ratingStar: scalar.nullish(),
  periodEndTime: scalar.nullish(),
  periodStartTime: scalar.nullish(),
});
function photo(value: string, market: string) {
  const url = new URL(value);
  const domains =
    market === "Tiki"
      ? ["tiki.vn", "tikicdn.com"]
      : market === "Lazada"
        ? ["slatic.net", "lazcdn.com", "lazada.vn"]
        : ["susercontent.com", "shopee.vn", "shopeemobile.com"];
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    url.href.length > 2000 ||
    !domains.some((d) => url.hostname === d || url.hostname.endsWith("." + d))
  )
    throw Error();
  return url.href;
}
function candidate(raw: unknown, market: string): Candidate {
  if (market === "Shopee công khai" || market === "Lazada") {
    const item = publicItem(raw, market);
    return { ...item, image: photo(item.image, market) };
  }
  if (market === "Shopee") {
    const r = shopee.parse(raw);
    const now = Date.now() / 1000;
    if (
      (r.periodEndTime && r.periodEndTime <= now) ||
      (r.periodStartTime && r.periodStartTime > now)
    )
      throw Error();
    return {
      code: "SH-" + r.shopId + "-" + r.itemId,
      name: r.productName,
      supplier: r.shopName,
      price: String(r.priceMin),
      link: "https://shopee.vn/product/" + r.shopId + "/" + r.itemId,
      image: photo(r.imageUrl, market),
      sold: r.sales ?? null,
      rating: r.ratingStar ?? null,
    };
  }
  // Cùng quy tắc xác minh mã và loại bỏ tham số theo dõi với src/discoverySources.ts.
  const r = tiki.parse(raw);
  const url = new URL(r.url_path, "https://tiki.vn/");
  if (
    url.origin !== "https://tiki.vn" ||
    url.username ||
    url.password ||
    !url.pathname.endsWith("-p" + r.id + ".html")
  )
    throw Error();
  const seller = url.searchParams.get("spid");
  url.search = "";
  url.hash = "";
  if (seller && /^\d+$/.test(seller)) url.searchParams.set("spid", seller);
  return {
    code: "TK-" + r.id + (seller && /^\d+$/.test(seller) ? "-" + seller : ""),
    name: r.name,
    supplier: r.seller_name || "Tiki · Chưa rõ nhà bán",
    price: String(r.price),
    image: photo(r.thumbnail_url, market),
    link: url.href,
    sold: r.quantity_sold?.value ?? null,
    rating: r.rating_average ?? null,
  };
}
export function rank(rows: unknown[], input: Request) {
  const unique = new Map<string, Candidate>();
  let unavailable = 0;
  for (const raw of rows) {
    try {
      if (
        input.market === "Tiki" && raw && typeof raw === "object" &&
        "inventory_status" in raw && raw.inventory_status === "out_of_stock"
      ) {
        unavailable++;
        continue;
      }
      const c = candidate(raw, input.market);
      if (
        !/^[1-9]\d{0,11}$/.test(c.price) ||
        c.link.length > 2000 ||
        (c.sold !== null && (!Number.isSafeInteger(c.sold) || c.sold < 0)) ||
        (c.rating !== null && (c.rating < 0 || c.rating > 5))
      )
        continue;
      if (!unique.has(c.code)) unique.set(c.code, c);
    } catch {
      continue;
    }
  }
  if (rows.length > unavailable && !unique.size) throw Error("invalidSource");
  return [...unique.values()]
    .filter((c) => !input.ceiling || Number(c.price) <= Number(input.ceiling))
    .sort(
      (a, b) =>
        (b.sold ?? -1) - (a.sold ?? -1) ||
        (b.rating ?? -1) - (a.rating ?? -1) ||
        Number(a.price) - Number(b.price),
    )
    .slice(0, 10);
}
export function paired(office: string, env: NodeJS.ProcessEnv = process.env) {
  return (
    !!office &&
    env.STUDIO_SHOPEE_OFFICE === office &&
    /^[A-Za-z0-9_-]{43}$/.test(env.PAIR_TOKEN || "") &&
    /^https:\/\/[a-z0-9.-]+$/.test(env.APP_ORIGIN || "")
  );
}
export function affiliateRequest(
  payload: { keyword: string } | { shopId: string; itemId: string },
  office: string,
  send: typeof fetch,
  env: NodeJS.ProcessEnv,
) {
  if (!paired(office, env)) throw Error("unpaired");
  return send("http://127.0.0.1:4318/api/shopee/offers", {
    signal: AbortSignal.timeout(12000),
    redirect: "error",
    credentials: "omit",
    cache: "no-store",
    method: "POST",
    headers: {
      "content-type": "application/json",
      Origin: env.APP_ORIGIN!,
      Authorization: "Bearer " + env.PAIR_TOKEN,
    },
    body: JSON.stringify(payload),
  });
}
export async function discover(
  input: Request,
  office: string,
  send = fetch,
  env = process.env,
): Promise<Report> {
  const opts: RequestInit = {
    signal: AbortSignal.timeout(12000),
    redirect: "error",
    credentials: "omit",
    cache: "no-store",
  };
  let res: Response;
  if (input.market === "Shopee công khai" || input.market === "Lazada") {
    const address = searchUrl(input.market, input.keyword);
    const html = await readHtml(() => send(address, { ...opts, redirect: "manual" }));
    const rows = listings(html, input.market);
    return { ...input, items: rank(rows, input), at: new Date().toISOString() };
  }
  if (input.market === "Shopee") {
    res = await affiliateRequest({ keyword: input.keyword }, office, send, env);
  } else {
    const params = new URLSearchParams({
      limit: "24",
      sort: "top_seller",
      ...(input.keyword ? { q: input.keyword } : { category: "1882" }),
    });
    res = await send("https://tiki.vn/api/v2/products?" + params, opts);
  }
  const text = await readBounded(res);
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw Error("invalidSource");
  }
  const rows = body?.[input.market === "Shopee" ? "nodes" : "data"];
  if (!Array.isArray(rows) || rows.length > 50) throw Error("invalidSource");
  return { ...input, items: rank(rows, input), at: new Date().toISOString() };
}

export function manualSource(fields: Record<string, string>) {
  const { link, name, supplier, price, image } = fields;
  const host = new URL(link).hostname;
  const market = host === "lazada.vn" || host === "www.lazada.vn"
    ? "Lazada" : "Shopee công khai";
  if (!/^https:\/\//i.test(link) || !/^https:\/\//i.test(image) ||
      !/^[1-9]\d{0,11}$/.test(price)) throw Error("invalidSource");
  const [item] = rank([{ link, name, supplier, price, image }], {
    market, keyword: "", ceiling: "",
  });
  return { name, supplier, price, link: item.link, image: item.image, code: item.code };
}
