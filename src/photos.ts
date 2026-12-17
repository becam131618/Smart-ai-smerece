import { sampleNames } from "./seed";
import { photoSource, type Product } from "./model";

// Only built-in examples with no source may use the illustration sheet.
const samples = [
  ...sampleNames,
  "Tai nghe thể thao",
  "Tai nghe chụp tai",
  "Quạt cầm tay",
  "Tai nghe mẫu",
  "Quạt mini mẫu",
];
const codes = [
  ...sampleNames.map((_, i) => "SP" + String(i + 1).padStart(3, "0")),
  "DEMO-01",
  "DEMO-02",
  "DEMO-03",
  "CSV01",
  "CSV02",
];
export function illustration(p: Product) {
  if (p.origin !== "Mẫu" || p.url || p.photo || p.affiliate) return -1;
  const i = codes.indexOf(p.code);
  return samples[i] === p.name ? i : -1;
}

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

export function productImage(data: unknown, base: string) {
  const nodes = Array.isArray(data) ? data : [data];
  for (const entry of nodes) {
    if (!entry || typeof entry !== "object") continue;
    const graph = Array.isArray(entry["@graph"]) ? entry["@graph"] : [entry];
    for (const node of graph) {
      if ([node?.["@type"]].flat().includes("Product")) {
        const photo = imageFrom(node.image, base);
        if (photo) return photo;
      }
    }
  }
}

// Parse inside an inert template. Never mount vendor markup or run its scripts.
export async function readPagePhoto(url: string, signal: AbortSignal) {
  if (!url.startsWith("https://") || !photoSource.safeParse(url).success)
    return;
  const response = await fetch(url, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok || !response.url.startsWith("https://")) return;
  const mime = response.headers.get("content-type") || "";
  if (mime.startsWith("image/")) return imageFrom(response.url, response.url);
  if (!mime.includes("text/html") && !mime.includes("application/json")) return;
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let html = "";
  while (html.length < 1500000) {
    const { value, done } = await reader.read();
    if (done) break;
    html += decoder.decode(value, { stream: true });
  }
  await reader.cancel();
  html += decoder.decode();
  if (mime.includes("application/json")) {
    const data = JSON.parse(html);
    return imageFrom(
      [data.image, data.images, data.imageUrl, data.image_url, data.thumbnail],
      response.url,
    );
  }
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  for (const tag of tpl.content.querySelectorAll(
    'script[type="application/ld+json"]',
  )) {
    try {
      const image = productImage(
        JSON.parse(tag.textContent || ""),
        response.url,
      );
      if (image) return image;
    } catch {
      /* Continue with other metadata. */
    }
  }
  for (const key of [
    "og:image:secure_url",
    "og:image",
    "og:image:url",
    "twitter:image",
    "twitter:image:src",
  ]) {
    const src = tpl.content
      .querySelector('meta[property="' + key + '"],meta[name="' + key + '"]')
      ?.getAttribute("content");
    const photo = imageFrom(src, response.url);
    if (photo) return photo;
  }
}

export function matchingPhotos(inventory: Product[], feed: Product[]) {
  const fresh = new Map(feed.map((p) => [p.code, p]));
  return inventory.flatMap((p) => {
    const item = fresh.get(p.code);
    if (
      !item?.photo ||
      p.photo === item.photo ||
      p.photo?.startsWith("data:") ||
      p.origin === "Mẫu" ||
      item.origin === "Mẫu" ||
      p.url !== item.url ||
      p.name !== item.name
    )
      return [];
    return [{ ...p, photo: item.photo }];
  });
}
