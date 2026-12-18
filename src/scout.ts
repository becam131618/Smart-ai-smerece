import { parseCatalog, rateOf } from "./catalog";
import { photoSource, normalize, type Product } from "./model";
import { assess } from "./research";
export const markets = [
  {
    name: "Tiki",
    hosts: ["tiki.vn"],
    prefix: "TK",
    pattern: /-p(\d+)\.html$/i,
  },
  {
    name: "Droppii",
    hosts: ["droppii.com", "droppii.vn"],
    prefix: "DP",
    pattern: undefined,
  },
  {
    name: "Shopee",
    hosts: ["shopee.vn", "shp.ee"],
    prefix: "SH",
    pattern: /(?:-i\.|\/product\/)(\d+)[./](\d+)/i,
  },
  {
    name: "Lazada",
    hosts: ["lazada.vn", "lzd.co"],
    prefix: "LZ",
    pattern: /-i(\d+)(?:-s(\d+))?/i,
  },
  {
    name: "TikTok Shop",
    hosts: ["tiktok.com", "tiktokshop.com"],
    prefix: "TT",
    pattern: /\/(?:product|view\/product)\/(?:[^/]+\/)?(\d{6,})/i,
  },
];
export function identify(link: string) {
  const u = new URL(link);
  if (u.protocol !== "https:" || u.username || u.password)
    throw Error("Cần liên kết HTTPS không kèm thông tin đăng nhập.");
  const market = markets.find((m) =>
    m.hosts.some((h) => u.hostname === h || u.hostname.endsWith("." + h)),
  );
  let path = u.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    path = u.pathname;
  }
  const match = market?.pattern?.exec(path);
  const spid = market?.prefix === "TK" ? u.searchParams.get("spid") : null;
  const code = match
    ? market!.prefix + "-" + match.slice(1).filter(Boolean).join("-")
    : "";
  const slug = match
    ? market?.prefix === "TT"
      ? path
          .split("/")
          .at(-2)
          ?.replace(/^product$/, "") || ""
      : path.slice(0, match.index).split("/").pop() || ""
    : "";
  return {
    market: market?.name ?? u.hostname,
    code,
    slug: slug.replace(/[-_]+/g, " ").trim(),
    key: code ? code + (spid && /^\d+$/.test(spid) ? "-" + spid : "") : u.href,
  };
}
export function category(name: string) {
  const text = normalize(name);
  const rules: [string, RegExp][] = [
    ["Công nghệ", /tai nghe|dien thoai|laptop|loa |ban phim|chuot |sac /],
    ["Gia dụng", /may xay|noi |chao |am sieu|quat |hut bui/],
    ["Thời trang", /ao |quan |giay |vay /],
    ["Làm đẹp", /son |serum|kem duong/],
  ];
  return rules.find(([, pattern]) => pattern.test(text))?.[0];
}
// A fragment can prefill a short code, never an arbitrary host or a request.
export function shopeePrefill(hash: string) {
  const code = /^#shopee\/([A-Za-z0-9_-]{1,64})$/.exec(hash)?.[1];
  return code ? "https://vn.shp.ee/" + code : "";
}

export function shopeeImage(link: string) {
  return (
    /^https:\/\/(?:down-vn\.img\.susercontent\.com|cf\.shopee\.vn)\/file\/[a-z0-9_-]+(?:[.?#].*)?$/i.test(
      link,
    ) && photoSource.safeParse(link).success
  );
}

export function shareWithPhoto(text: string, html: string) {
  // Use only a single photo from the copied product card. Do not render clipboard markup.
  const links = text.match(/https:\/\/[^\s<>"']+/gi) ?? [];
  if (
    !html ||
    html.length > 500000 ||
    links.length !== 1 ||
    !/^https:\/\/(?:[\w-]+\.)*(?:shp\.ee|shopee\.vn)\//i.test(links[0])
  )
    return text;
  const template = document.createElement("template");
  template.innerHTML = html;
  const photos = new Set(
    [...template.content.querySelectorAll("img[src]")]
      .map((img) => img.getAttribute("src") || "")
      .filter(shopeeImage),
  );
  return photos.size === 1 ? text + "\n" + [...photos][0] : text;
}

export function parseShare(raw: string): Product {
  const links = (raw.match(/https:\/\/[^\s<>"']+/gi) ?? []).map((value) =>
    value.replace(/[),.!;]+$/, ""),
  );
  const isImage = (value: string) =>
    shopeeImage(value) || /\.(png|jpe?g|webp|avif)(?:[?#]|$)/i.test(value);
  const picture = links.find(isImage);
  const link = links.find((value) => !isImage(value));
  const photo = photoSource.safeParse(picture);
  if (!link)
    throw Error("Hãy dán liên kết HTTPS hoặc nội dung chia sẻ có liên kết.");
  const info = identify(link);
  const text = raw.replace(/https:\/\/[^\s]+/gi, "").trim();
  const amounts = [
    ...text.matchAll(/(?:[₫đ]\s*\d[\d.,]*|\d[\d.,]*\s*(?:₫|đ|vnd\b))/giu),
  ];
  const digits = amounts[0]?.[0].replace(/[₫đ\s]|vnd/gi, "") ?? "";
  const price =
    amounts.length === 1 && /^(?:\d+|\d{1,3}(?:[.,]\d{3})+)$/.test(digits)
      ? Number(digits.replace(/[.,]/g, ""))
      : 0;
  const name =
    text
      .split(/(?:với giá|giá chỉ|giá bán|tại Shopee|trên Lazada|mua ngay)/i)[0]
      .replace(amounts[0]?.[0] ?? "", "")
      .replace(/^xem ngay\s+/i, "")
      .replace(/[-:,!\s]+$/, "")
      .trim() || info.slug;
  return {
    url: link,
    photo: photo.success ? photo.data : undefined,
    name,
    category: category(name) ?? "",
    price,
    code: info.code || "SP-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
    origin: "Tự nhập",
  };
}
export function duplicate(p: Product, items: Product[]) {
  return items.some(
    (i) =>
      i.code === p.code ||
      !!(p.url && i.url && identify(p.url).key === identify(i.url).key),
  );
}
export function rank(
  batch: Product[],
  items: Product[],
  query: string,
  max: number,
  min: number,
  order = "score",
) {
  const codes = new Set(items.map((p) => p.code));
  const links = new Set(
    items.filter((p) => p.url).map((p) => identify(p.url).key),
  );
  const candidates = batch.filter((p) => {
    const link = p.url && identify(p.url).key;
    if (codes.has(p.code) || (link && links.has(link))) return false;
    codes.add(p.code);
    if (link) links.add(link);
    return (
      normalize(
        [p.name, p.category, p.seller, p.research?.supplier].join(" "),
      ).includes(normalize(query)) &&
      (!max || p.price <= max) &&
      (!min || (rateOf(p) ?? 0) >= min)
    );
  });
  const score = (p: Product) => (p.research ? assess(p.research).total : -1);
  if (order === "income")
    return candidates.sort(
      (a, b) => payout(b) - payout(a) || score(b) - score(a),
    );
  if (order === "price") return candidates.sort((a, b) => a.price - b.price);
  return candidates.sort((a, b) => score(b) - score(a) || a.price - b.price);
}
export async function fetchCatalog(url: string, signal: AbortSignal) {
  if (url !== "./demo.json") identify(url);
  const res = await fetch(url, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
  });
  if (!res.ok) throw Error("Không tải được danh mục.");
  return parseCatalog(await res.text());
}

export function payout(p: Product) {
  const rate = rateOf(p);
  return rate == null ? -1 : Math.round((p.price * rate) / 100);
}
