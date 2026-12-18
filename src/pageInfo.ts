import { photoSource } from "./model";
export function imageFrom(value: unknown, base?: string): string | undefined {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = imageFrom(item, base);
      if (found) return found;
    }
  } else if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return imageFrom([obj.contentUrl, obj.url, obj.src], base);
  } else if (typeof value === "string" && value.trim()) {
    try {
      const src = base ? new URL(value, base).href : value.trim();
      const checked = photoSource.safeParse(src);
      if (checked.success && (!base || src.startsWith("https://")))
        return checked.data;
    } catch {
      /* Ignore invalid candidates. */
    }
  }
}

export type Listing = { name?: string; price?: number; photo?: string };

function title(value: unknown) {
  if (typeof value !== "string") return;
  const text = value
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s+[|–-]\s+Shopee(?: Việt Nam)?$/i, "")
    .trim();
  if (text && text.length <= 500) return text;
}

// Take only a single unambiguous VND price. Never infer a discount or variant.
export function dong(value: unknown, currency: unknown) {
  if (typeof currency !== "string" || currency.trim().toUpperCase() !== "VND")
    return;
  if (typeof value !== "number" && typeof value !== "string") return;
  const text = String(value).trim();
  if (!/^\d+(?:\.0{1,2})?$/.test(text)) return;
  const n = Number(text);
  if (Number.isSafeInteger(n) && n > 0) return n;
}
type Metadata = Record<string, unknown>;
function record(value: unknown): value is Metadata {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [value];
}
function products(data: unknown) {
  return array(data)
    .filter(record)
    .flatMap((node) => array(node["@graph"] ?? node))
    .filter(record)
    .filter((node) => array(node["@type"]).includes("Product"));
}
export function structuredListing(
  data: unknown,
  base: string,
): Listing | undefined {
  const items = products(data);
  if (items.length !== 1) return;
  const item = items[0];
  const offers = array(item.offers);
  const price =
    offers.length === 1 &&
    record(offers[0]) &&
    offers[0].lowPrice == null &&
    offers[0].highPrice == null
      ? dong(offers[0].price, offers[0].priceCurrency)
      : undefined;
  return { name: title(item.name), photo: imageFrom(item.image, base), price };
}

function metadata(doc: DocumentFragment, ...keys: string[]) {
  for (const key of keys) {
    const content = doc
      .querySelector('meta[property="' + key + '"],meta[name="' + key + '"]')
      ?.getAttribute("content")
      ?.trim();
    if (content) return content;
  }
}

export function listingFromHtml(html: string, base?: string) {
  const template = document.createElement("template");
  template.innerHTML = html;
  const doc = template.content;
  const url =
    base ||
    doc.querySelector('link[rel="canonical"]')?.getAttribute("href") ||
    metadata(doc, "og:url");
  if (!url) throw Error("Trang thiếu địa chỉ sản phẩm gốc.");
  const items: Metadata[] = [];
  for (const tag of doc.querySelectorAll(
    'script[type="application/ld+json"]',
  )) {
    try {
      items.push(...products(JSON.parse(tag.textContent || "")));
    } catch {
      /* Other metadata may still be available. */
    }
  }
  if (items.length > 1)
    throw Error(
      "Trang có nhiều sản phẩm. Hãy lưu trang chi tiết của một sản phẩm.",
    );
  const item = structuredListing(items, url);
  let photo =
    item?.photo ??
    imageFrom(
      metadata(
        doc,
        "og:image:secure_url",
        "og:image",
        "og:image:url",
        "twitter:image",
        "twitter:image:src",
      ),
      url,
    );
  const name =
    item?.name ??
    title(
      metadata(doc, "og:title", "twitter:title") ||
        doc.querySelector("h1")?.textContent,
    );
  // Some saved pages include just the rendered heading and its matching image.
  if (!photo && name && name.length >= 4) {
    const matches = new Set<string>();
    for (const img of doc.querySelectorAll("img[alt]")) {
      if (title(img.getAttribute("alt")) !== name) continue;
      const src = imageFrom(
        [img.getAttribute("data-src"), img.getAttribute("src")],
        url,
      );
      if (src) matches.add(src);
    }
    if (matches.size === 1) photo = [...matches][0];
  }
  const price =
    item?.price ??
    (items[0]?.offers
      ? undefined
      : dong(
          metadata(doc, "product:price:amount", "og:price:amount"),
          metadata(doc, "product:price:currency", "og:price:currency"),
        ));
  return { url, name, photo, price };
}
