import {
  imageFrom,
  listingFromHtml,
  structuredListing,
  dong,
  type Listing,
} from "./pageInfo";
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

// Parse inside an inert template. Never mount vendor markup or run its scripts.
export async function readListing(
  url: string,
  signal: AbortSignal,
): Promise<Listing | undefined> {
  if (!url.startsWith("https://") || !photoSource.safeParse(url).success)
    return;
  const response = await fetch(url, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok || !response.url.startsWith("https://")) return;
  const mime = response.headers.get("content-type") || "";
  if (mime.startsWith("image/"))
    return { photo: imageFrom(response.url, response.url) };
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
    return (
      structuredListing(data, response.url) ?? {
        name:
          typeof data.name === "string"
            ? data.name.trim().slice(0, 500)
            : undefined,
        price: dong(data.price, data.priceCurrency ?? data.currency),
        photo: imageFrom(
          [
            data.image,
            data.images,
            data.imageUrl,
            data.image_url,
            data.thumbnail,
          ],
          response.url,
        ),
      }
    );
  }
  return listingFromHtml(html, response.url);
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
