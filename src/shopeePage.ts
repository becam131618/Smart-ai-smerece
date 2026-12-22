import { SourceReadError } from "./sourceFailure";
import { priceDeadline } from "./priceDeadline";
import { unavailableStatus } from "./publicAlerts";
import { publicRating } from "./publicResearch";
import { lazadaLink, parseLazada } from "./lazadaPage";
import type { PublicMarket } from "./publicMarket";
import { readArchive } from "./webarchive";
import { parseShopee } from "./shopee";
import { dong, imageFrom, structuredListing } from "./pageInfo";

// Each card must supply its own identity, image and price. Do not borrow fields
// from neighboring products, or inspect scripts other than JSON-LD.
function shopeeLink(raw: unknown, base: string) {
  if (typeof raw !== "string" || !raw.trim()) return;
  try {
    const url = new URL(raw, base);
    if (
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      !["shopee.vn", "www.shopee.vn"].includes(url.hostname)
    )
      return;
    const match =
      /^\/(?:product\/(\d+)\/(\d+)|[^/]+-i\.(\d+)\.(\d+))\/?$/i.exec(
        url.pathname,
      );
    if (!match) return;
    return {
      productLink: url.href,
      shopId: match[1] ?? match[3],
      itemId: match[2] ?? match[4],
    };
  } catch {
    return;
  }
}

export function listingAddress(market: PublicMarket, raw: string) {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" || u.username || u.password || u.port) return;
    const shortHosts =
      market === "Shopee"
        ? ["vn.shp.ee", "s.shopee.vn", "shope.ee"]
        : ["s.lazada.vn", "s.lzd.co"];
    const url = u.origin + u.pathname;
    if (
      shortHosts.includes(u.hostname) &&
      /^\/[a-zA-Z0-9_.-]+\/?$/.test(u.pathname)
    )
      return { url, short: true };
    const parse = market === "Shopee" ? shopeeLink : lazadaLink;
    if (parse(url, url)) return { url, short: false };
  } catch {
    return;
  }
}

export function cardPrice(text: string) {
  const value = text.replace(/[\s\u200b]+/g, " ").trim();
  const signs = Array.from(value.matchAll(/₫|(?<!\p{L})đ(?!\p{L})/gu));
  if (signs.length !== 1) return;
  const [before, after] = [
    value.slice(0, signs[0].index).trim(),
    value.slice(signs[0].index! + 1).trim(),
  ];
  const left = before.match(/[\d.,]+$/)?.[0],
    right = after.match(/^[\d.,]+/)?.[0];
  if (left && right) return;
  const raw = left ?? right;
  if (!raw) return;
  const rest = left ? before.slice(0, -raw.length) : after.slice(raw.length);
  if (
    left
      ? /\d\s*[-–~]\s*$/.test(rest)
      : /^\s*(?:[-–~]\s*\d|[kK]|nghìn|triệu|\d)/.test(rest)
  )
    return;
  if (left && /^[-–~]\s*\d/.test(after)) return;
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(raw)) return;
  const amount = Number(raw.replaceAll(".", ""));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : undefined;
}

type Entry = Record<string, unknown>;
function objects(value: unknown): Entry[] {
  return (Array.isArray(value) ? value : [value]).filter(
    (v) => !!v && typeof v === "object" && !Array.isArray(v),
  );
}
function listings(data: unknown) {
  return objects(data)
    .flatMap((v) => objects(v["@graph"] ?? v))
    .flatMap((v) =>
      v["@type"] === "ItemList"
        ? objects(v.itemListElement).flatMap((item) =>
            objects(item.item ?? item),
          )
        : [v],
    )
    .filter((v) => v["@type"] === "Product");
}

// A visible, exact count has no implicit time window.
export function cardSales(text: string) {
  const match = text
    .trim()
    .match(/đã bán\s+([0-9.]+)(?:\s*(?:sản phẩm|lượt))?$/iu);
  if (!match || !/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(match[1])) return;
  const sales = Number(match[1].replaceAll(".", ""));
  return Number.isSafeInteger(sales) ? sales : undefined;
}

export async function scanShopeePage(file: File) {
  return scanMarketHtml(await readArchive(file), "Shopee");
}
export class WrongMarketPage extends SourceReadError {
  constructor(message: string) {
    super("mismatch", message);
  }
}

export function scanMarketHtml(
  source: { html: string; url?: string; pasted?: boolean },
  market: PublicMarket,
) {
  const linkOf = market === "Shopee" ? shopeeLink : lazadaLink;
  const template = document.createElement("template");
  template.innerHTML = source.html;
  const doc = template.content;
  // Clipboard fragments have no trusted page URL. Only accept absolute marketplace links.
  const base = source.pasted
    ? "https://invalid.invalid/"
    : (source.url ??
      doc.querySelector('link[rel="canonical"]')?.getAttribute("href") ??
      doc.querySelector('meta[property="og:url"]')?.getAttribute("content"));
  const host =
    market === "Shopee"
      ? /^https:\/\/(?:www\.)?shopee\.vn\//i
      : /^https:\/\/(?:www\.)?lazada\.vn\//i;
  if (!base || (!source.pasted && !host.test(base)))
    throw new WrongMarketPage(
      "Cần trang công khai đúng sàn " + market + " Việt Nam.",
    );
  const detail = linkOf(base, base);
  const matches = (link: ReturnType<typeof linkOf>) =>
    !!link &&
    (!detail ||
      (detail.itemId === link.itemId && detail.shopId === link.shopId));
  if (detail) {
    for (const el of doc.querySelectorAll(
      'link[rel="canonical"],meta[property="og:url"]',
    )) {
      const raw = el.getAttribute("href") ?? el.getAttribute("content");
      if (raw && !matches(linkOf(raw, base)))
        throw new SourceReadError(
          "mismatch",
          "Mã sản phẩm trên trang không khớp với đường dẫn. Kiểm tra lại nguồn.",
        );
    }
  }
  const nodes: Entry[] = [];
  const unavailable = new Set<string>();
  const terms = new Map<string, { inStock: boolean; validUntil?: number }>();
  const ratings = new Map<
    string,
    NonNullable<ReturnType<typeof publicRating>>
  >();
  let hasOffers = false;
  const scripts = source.pasted
    ? []
    : doc.querySelectorAll('script[type="application/ld+json"]');
  for (const tag of scripts) {
    let data: unknown;
    try {
      data = JSON.parse(tag.textContent ?? "");
    } catch {
      continue;
    }
    const products = listings(data);
    for (const item of products) {
      if (nodes.length >= 1000) break;
      const offers = objects(item.offers);
      const link = linkOf(
        item.url ??
          offers[0]?.url ??
          (products.length === 1 &&
          item["@type"] === "Product" &&
          scripts.length === 1
            ? base
            : undefined),
        base,
      );
      if (!link || !matches(link)) continue;
      const target = linkOf(offers[0]?.url, base);
      if (
        offers[0]?.url &&
        (!target ||
          target.itemId !== link.itemId ||
          target.shopId !== link.shopId)
      )
        continue;
      if (item.offers != null) hasOffers = true;
      const details = structuredListing(item, base);
      const rating = publicRating(item.aggregateRating);
      const code =
        market === "Shopee"
          ? "SH-" + link.shopId + "-" + link.itemId
          : link.itemId;
      if (offers.length === 1 && unavailableStatus(offers[0].availability))
        unavailable.add(code);
      if (offers.length === 1 && details?.price) {
        const offer = offers[0];
        const inStock =
          typeof offer.availability === "string" &&
          /^(?:https?:\/\/schema\.org\/)?InStock$/.test(
            offer.availability.trim(),
          );
        const validUntil = priceDeadline(offer.priceValidUntil);
        const previous = terms.get(code);
        terms.set(code, {
          inStock: inStock && previous?.inStock !== false,
          validUntil:
            previous?.validUntil === undefined
              ? validUntil
              : Math.min(previous.validUntil, validUntil ?? Infinity),
        });
      }
      if (rating && !ratings.has(code)) ratings.set(code, rating);
      nodes.push({
        ...link,
        productName: details?.name,
        imageUrl: details?.photo,
        priceMin: details?.price,
      });
    }
  }
  // Use page-level metadata only on an identified product page, never on a search result.
  if (detail && nodes.length <= 1) {
    const meta = (key: string) =>
      doc
        .querySelector('meta[property="' + key + '"],meta[name="' + key + '"]')
        ?.getAttribute("content")
        ?.trim();
    const price = dong(
      meta("product:price:amount") ?? meta("og:price:amount"),
      meta("product:price:currency") ?? meta("og:price:currency"),
    );
    const photo = imageFrom(
      [
        meta("og:image:secure_url"),
        meta("og:image"),
        meta("og:image:url"),
        meta("twitter:image"),
      ],
      base,
    );
    const name = meta("og:title") ?? meta("twitter:title");
    const row = nodes[0];
    if (row) {
      row.productName ??= name;
      row.imageUrl ??= photo;
      if (!hasOffers) row.priceMin ??= price;
    } else if (name && name.length <= 500 && price && photo)
      nodes.push({
        ...detail,
        productName: name,
        imageUrl: photo,
        priceMin: price,
      });
  }
  const selector = '[data-qa-locator="product-item"]';
  for (const a of doc.querySelectorAll(
    market === "Lazada" ? selector + ",a[href]" : "a[href]",
  )) {
    if (nodes.length >= 1000) break;
    if (market === "Lazada" && a.parentElement?.closest(selector)) continue;
    const links =
      market === "Lazada" && a.matches(selector)
        ? Array.from(a.querySelectorAll("a[href]"))
            .map((el) => linkOf(el.getAttribute("href"), base))
            .filter(Boolean)
        : [linkOf(a.getAttribute("href"), base)];
    const link = links[0];
    if (links.some((other) => other?.itemId !== link?.itemId)) continue;
    if (!link || !matches(link)) continue;
    const images = a.querySelectorAll("img[alt], img[title]");
    const img = images.length === 1 ? images[0] : undefined;
    const name =
      img?.getAttribute("alt")?.trim() || img?.getAttribute("title")?.trim();
    const raw = img?.getAttribute("data-src") || img?.getAttribute("src");
    const imageUrl = raw?.startsWith("//") ? "https:" + raw : raw;
    const card = a.cloneNode(true) as Element;
    card
      .querySelectorAll("script,style,del,s,[hidden],template")
      .forEach((el) => el.remove());
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    const parts: string[] = [];
    while (walker.nextNode()) parts.push(walker.currentNode.textContent ?? "");
    const text = parts.join(" ");
    nodes.push({
      ...link,
      productName:
        name && name.length >= 4 && name.length <= 500 ? name : undefined,
      imageUrl,
      priceMin: cardPrice(text),
      sales: cardSales(text),
    });
  }
  const result = market === "Shopee" ? parseShopee(nodes) : parseLazada(nodes);
  const diagnostic =
    detail && !nodes.length
      ? "Trang chi tiết chưa có đủ tên, ảnh và giá theo đúng mã sản phẩm."
      : scanDiagnostic(nodes);
  if (!result.rows.length && !unavailable.size)
    throw new SourceReadError(
      "incomplete",
      diagnostic +
        " Hãy mở đúng sàn, chờ tải đủ ảnh và giá rồi thử bản lưu Safari.",
    );

  return {
    ...result,
    detailAddress: detail && listingAddress(market, detail.productLink)?.url,
    diagnostic,
    unavailable: [...unavailable],
    rows: result.rows
      .filter((row) => !unavailable.has(row.p.code))
      .map((row) => ({
        ...row,
        ...ratings.get(row.p.code),
        publicTerms: terms.get(row.p.code),
      })),
  };
}

export function scanDiagnostic(nodes: Entry[]) {
  if (!nodes.length)
    return "Không thấy liên kết sản phẩm đầy đủ của sàn đã chọn.";
  const missing = (field: string) =>
    nodes.filter((node) => !node[field]).length;
  const details = [
    ["productName", "thiếu tên"],
    ["imageUrl", "thiếu ảnh"],
    ["priceMin", "giá không rõ"],
  ]
    .map(([field, label]) => {
      const count = missing(field);
      return count ? count + " " + label : "";
    })
    .filter(Boolean);
  return (
    "Đã đọc " +
    nodes.length +
    " mục có mã. " +
    (details.length
      ? details.join(", ") + ". Một mục có thể thiếu nhiều trường."
      : "Kiểm tra ảnh đúng nguồn và các mã trùng.")
  );
}

// Only the cleaned product URL leaves the input, never the accompanying share text.
export function sharedListing(text: string) {
  if (text.length > 4096 || text.match(/https?:\/\//gi)?.length !== 1) return;
  const raw = text
    .match(/(?:^|[\s(【（])(https:\/\/[^\s<>【】]+)/i)?.[1]
    .replace(/[).,!！?）]+$/g, "");
  if (!raw) return;
  for (const market of ["Shopee", "Lazada"] as const) {
    const listing = listingAddress(market, raw);
    if (listing) return { ...listing, market };
  }
}
