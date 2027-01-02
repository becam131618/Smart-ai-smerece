import { checkStructure, maxBytes, scriptBlocks } from "./market-html.ts";
import { z } from "zod";

export type Site = "Lazada" | "Shopee công khai";
export function searchUrl(site: Site, keyword: string) {
  if (!keyword.trim()) throw Error("keywordRequired");
  return (
    (site === "Lazada"
      ? "https://www.lazada.vn/catalog/?q="
      : "https://shopee.vn/search?keyword=") +
    encodeURIComponent(keyword.trim())
  );
}
export async function readBounded(res: Response) {
  return new TextDecoder().decode(await readBytes(res));
}
let active = 0;

// Giới hạn cục bộ, dùng chung cho tìm kiếm và kiểm tra trang chi tiết.
export async function readHtml(load: () => Promise<Response>) {
  if (active >= 4) throw Error("limited");
  active++;
  try {
    const response = await load();
    const type = response.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();
    if (
      response.ok &&
      type &&
      !["text/html", "application/xhtml+xml", "text/plain"].includes(type)
    ) {
      await response.body?.cancel().catch(() => {});
      throw Error("invalidSource");
    }
    const html = await readBounded(response);
    // Một số trang công khai trả text/plain. Chỉ đọc khi có dấu hiệu HTML.
    if ((!type || type === "text/plain") && !html.trimStart().startsWith("<"))
      throw Error("noStructuredData");
    return html;
  } finally {
    active--;
  }
}

export async function readBytes(res: Response) {
  const statusError =
    res.status === 429
      ? "limited"
      : [401, 403].includes(res.status)
        ? "denied"
        : res.status >= 300 && res.status < 400
          ? "redirected"
          : !res.ok || !res.body
            ? "offline"
            : Number(res.headers.get("content-length")) > maxBytes
              ? "tooLarge"
              : null;
  if (statusError || !res.body) {
    await res.body?.cancel().catch(() => {});
    throw Error(statusError ?? "offline");
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes || chunks.length >= 8192) throw Error("tooLarge");
      chunks.push(value);
    }
    return Buffer.concat(chunks, total);
  } finally {
    await reader.cancel().catch(() => {});
  }
}
type Entry = Record<string, unknown>;
function objects(input: unknown): Entry[] {
  return (Array.isArray(input) ? input : [input]).filter(
    (e): e is Entry => !!e && typeof e === "object" && !Array.isArray(e),
  );
}
// Cùng cấu trúc với Vite src/shopeePage.ts. Parse only data, never run page scripts.
function products(data: unknown) {
  return objects(data)
    .flatMap((o) => objects(o["@graph"] ?? o))
    .flatMap((o) => {
      if (o["@type"] === "ItemList")
        return objects(o.itemListElement).flatMap((i) => objects(i.item ?? i));
      return [o, ...objects(o.mainEntity)];
    })
    .filter((o) => o["@type"] === "Product");
}
function field(o: unknown, key: string) {
  return objects(o)[0]?.[key];
}
function fromSchema(p: Entry) {
  const offers = objects(p.offers);
  if (offers.length !== 1) return;
  const offer = offers[0];
  if (
    offer.priceCurrency !== "VND" ||
    /OutOfStock|Discontinued|SoldOut/i.test(String(offer.availability))
  )
    return;
  const img = Array.isArray(p.image) ? p.image[0] : p.image;
  return {
    name: p.name,
    link: p.url ?? offer.url,
    offerUrl: offer.url,
    image: field(img, "url") ?? img,
    price: offer.price ?? offer.lowPrice,
    supplier: field(offer.seller, "name"),
    rating: field(p.aggregateRating, "ratingValue"),
  };
}
export function listings(html: string, site: Site | "Tiki") {
  const rows: unknown[] = [];
  for (const { type, text: script } of scriptBlocks(html)) {
    const lazada = site === "Lazada" && /^\s*window\.pageData\s*=/.test(script);
    if (type !== "application/ld+json" && !lazada) continue;
    checkStructure(script);
    try {
      if (type === "application/ld+json") {
        for (const item of products(JSON.parse(script))) {
          const row = fromSchema(item);
          if (row) rows.push(row);
          if (rows.length === 100) return rows;
        }
      } else if (lazada) {
        const page = JSON.parse(
          script
            .replace(/^\s*window\.pageData\s*=\s*/, "")
            .trim()
            .replace(/;$/, ""),
        );
        for (const p of objects(page?.mods?.listItems)) {
          if (p.currency && p.currency !== "VND") continue;
          if (p.inStock === false) continue;
          rows.push({
            name: p.name,
            link: p.itemUrl,
            image: p.image,
            price: p.price,
            supplier: p.sellerName,
            rating: p.ratingScore,
            itemId: p.itemId,
            sold: p.sold,
          });
          if (rows.length === 100) return rows;
        }
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw Error("invalidSource");
    }
  }
  if (
    !rows.length &&
    site === "Lazada" &&
    html.includes("/_____tmd_____/punish?")
  )
    throw Error("denied");
  if (!rows.length) throw Error("noStructuredData");
  return rows;
}
const str = z.string().trim().min(1).max(2000);
const number = z
  .union([z.number(), z.string().regex(/^\d+(\.\d+)?$/)])
  .transform(Number);
const listing = z.object({
  name: str.max(160),
  link: str,
  offerUrl: str.optional(),
  image: str,
  price: number,
  supplier: str.max(160).nullish(),
  rating: number.nullish(),
  sold: z.unknown().optional(),
  itemId: z.union([z.string(), z.number().int()]).nullish(),
});
function identify(raw: string, site: Site) {
  const lazada = site === "Lazada";
  const domain = lazada ? "lazada.vn" : "shopee.vn";
  const u = new URL(
    raw,
    lazada ? "https://www.lazada.vn/" : "https://shopee.vn/",
  );
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    ![domain, "www." + domain].includes(u.hostname)
  )
    throw Error();
  if (lazada) {
    const match = u.pathname.match(
      /^\/products\/[^/]*-i([1-9]\d{0,18})(?:-s([1-9]\d{0,18}))?\.html$/i,
    );
    if (!match) throw Error();
    return {
      code: "LZ-" + match[1] + (match[2] ? "-" + match[2] : ""),
      link: u.origin + u.pathname,
      id: match[1],
    };
  }
  const m =
    u.pathname.match(/^\/product\/([1-9]\d{0,18})\/([1-9]\d{0,18})\/?$/) ??
    u.pathname.match(/^\/[^/]+-i\.([1-9]\d{0,18})\.([1-9]\d{0,18})\/?$/);
  if (!m) throw Error();
  return {
    code: "SH-" + m[1] + "-" + m[2],
    link: "https://shopee.vn/product/" + m[1] + "/" + m[2],
    id: m[2],
  };
}
export function publicItem(raw: unknown, site: Site) {
  const r = listing.parse(raw);
  const source = identify(r.link, site);
  if (
    (r.offerUrl && identify(r.offerUrl, site).code !== source.code) ||
    (r.itemId != null && String(r.itemId) !== source.id)
  )
    throw Error();
  return {
    code: source.code,
    link: source.link,
    name: r.name,
    supplier: r.supplier || site + " · Chưa rõ nhà bán",
    price: String(r.price),
    image: r.image.startsWith("//") ? "https:" + r.image : r.image,
    sold: typeof r.sold === "number" ? r.sold : null,
    rating: r.rating ?? null,
  };
}
