import { z } from "zod";
import { salesPeriod } from "./marketEvidence";
import { category, identify } from "./scout";
import { product, publicHttps } from "./model";
import type { Offer } from "./discovery";
import { readCSV } from "./catalog";

const decimal = z
  .union([z.string().regex(/^\d+(?:\.\d+)?$/), z.number()])
  .transform(Number)
  .pipe(z.number().nonnegative());
const amount = decimal.pipe(z.number().int().positive());
const id = z
  .union([z.string().regex(/^[1-9]\d{0,18}$/), z.number().int().positive()])
  .transform(String);
const https = publicHttps.pipe(
  z.string().refine((value) => !new URL(value).port),
);
const node = z.object({
  itemId: id,
  shopId: id,
  shopName: z.string().trim().nullish(),
  productName: z.string().trim().min(1),
  productLink: https,
  imageUrl: https.pipe(
    z.url({
      hostname: /(^|\.)(susercontent\.com|shopee\.vn|shopeemobile\.com)$/i,
    }),
  ),
  priceMin: amount,
  priceMax: amount.nullish(),
  sourceUpdatedAt: z.iso.datetime({ offset: true }).optional(),
  weeklySales: salesPeriod.optional(),
  sales: decimal.pipe(z.number().int()).nullish(),
  ratingStar: decimal.pipe(z.number().max(5)).nullish(),
  commissionRate: decimal.pipe(z.number().max(1)).nullish(),
  offerLink: z.string().nullish(),
  periodStartTime: decimal.pipe(z.number().int()).nullish(),
  periodEndTime: decimal.pipe(z.number().int().max(253402300799)).nullish(),
  origin: z.string().optional(),
  sample: z.boolean().optional(),
});

export function productCode(url: URL) {
  if (
    !["shopee.vn", "www.shopee.vn"].includes(url.hostname) ||
    !/^\/(?:product\/\d+\/\d+|[^/]+-i\.\d+\.\d+)\/?$/i.test(url.pathname)
  )
    return;
  return identify(url.href).code;
}
export function validLink(
  link: string | undefined | null,
  code: string,
  productUrl: string,
) {
  const parsed = https.safeParse(link);
  if (!parsed.success || parsed.data === productUrl) return;
  const url = new URL(parsed.data);
  if (
    ["s.shopee.vn", "shope.ee", "vn.shp.ee"].includes(url.hostname) &&
    /^\/[a-z0-9_-]+\/?$/i.test(url.pathname)
  )
    return parsed.data;
  if (productCode(url) === code && url.search) return parsed.data;
}
export function parseShopee(input: unknown, at = Date.now()) {
  const nodes = z.array(z.unknown()).max(1000).parse(input);
  const rows: Offer[] = [];
  const seen = new Set<string>();
  for (const raw of nodes) {
    const checked = node.safeParse(raw);
    if (!checked.success) continue;
    const n = checked.data;
    if (n.sample || /^(mẫu|demo|sample)$/i.test(n.origin ?? "")) continue;
    const code = "SH-" + n.shopId + "-" + n.itemId;
    const link = new URL(n.productLink);
    if (productCode(link) !== code || seen.has(code)) continue;
    if (
      (n.periodStartTime && n.periodStartTime * 1000 > at) ||
      (n.periodEndTime && n.periodEndTime * 1000 <= at) ||
      (n.priceMax != null && n.priceMax < n.priceMin)
    )
      continue;
    link.search = "";
    link.hash = "";
    const parsed = product.safeParse({
      code,
      name: n.productName,
      url: link.href,
      photo: n.imageUrl,
      category: category(n.productName) ?? "Chưa phân nhóm",
      price: n.priceMin,
      origin: "Danh mục",
      sourceUpdatedAt: n.sourceUpdatedAt,
      weeklySales: n.weeklySales,
      seller: n.shopName || undefined,
      feedCommission:
        n.commissionRate == null
          ? undefined
          : Number((n.commissionRate * 100).toFixed(6)),
    });
    if (!parsed.success) continue;
    seen.add(code);
    rows.push({
      p: parsed.data,
      sold: n.sales ?? undefined,
      rating: n.ratingStar || undefined,
      shopee: {
        max: n.priceMax ?? n.priceMin,
        ends: n.periodEndTime ? n.periodEndTime * 1000 : undefined,
        offerLink: validLink(n.offerLink, code, link.href),
      },
    });
  }
  return { rows, invalid: nodes.length - rows.length };
}

// Only explicitly recognized local product files use Shopee's rate convention.
export function readShopeeFile(text: string, at = Date.now()) {
  const input = text.trim();
  if (input.startsWith("{")) {
    const json = JSON.parse(input);
    if (json.errors?.length) throw Error("Lỗi trong tệp Shopee");
    return parseShopee(
      json.data?.productOfferV2?.nodes ??
        json.productOfferV2?.nodes ??
        json.nodes,
      at,
    );
  }
  if (input.startsWith("[")) return;
  const header = input.split(/\r?\n/, 1)[0];
  if (
    !/shop[ _]id/i.test(header) ||
    !/item[ _]id/i.test(header) ||
    !/product[ _]link/i.test(header)
  )
    return;
  const rows = readCSV(input);
  return parseShopee(
    rows.map((r) => {
      const percent = (r["commission rate"] || r["hoa hong"] || "").replace(
        ",",
        ".",
      );
      const previous = r["sold previous 7d"] || r["da ban 7 ngay truoc"];
      const current = r["sold 7d"] || r["da ban 7 ngay"];
      const end = r["period end"] || r["den ngay"];
      const count = (n: string) => (/^\d+$/.test(n) ? Number(n) : NaN);
      return {
        weeklySales:
          previous || current || end
            ? { previous: count(previous), current: count(current), end }
            : undefined,
        sourceUpdatedAt:
          r["nguon cap nhat luc"] || r["source updated at"] || undefined,
        itemId: r["item id"],
        shopId: r["shop id"],
        shopName: r["shop name"],
        productName: r["product name"] || r["item name"],
        productLink: r["product link"],
        imageUrl: r["image url"] || r["product image"],
        priceMin: r["price min"] || r.price,
        priceMax: r["price max"] || undefined,
        sales: r.sales || undefined,
        ratingStar: r["rating star"] || undefined,
        offerLink: r["offer link"] || r["affiliate link"],
        origin: r.origin || r.nguon,
        periodStartTime: r["period start time"] || undefined,
        periodEndTime: r["period end time"] || undefined,
        commissionRate: !percent
          ? undefined
          : /^\d+(?:\.\d+)?%?$/.test(percent)
            ? Number(percent.replace("%", "")) / 100
            : NaN,
      };
    }),
    at,
  );
}

export type ShopeeAccess = { token: string; gateway?: string };
export function gatewayOrigin(address: string) {
  if (
    !/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}\/?$/i.test(
      address,
    )
  )
    return;
  try {
    return new URL(address).origin;
  } catch {
    return;
  }
}
export const validPairToken = (token: string) =>
  /^[A-Za-z0-9_-]{43}$/.test(token);
export function privateHost(origin: string) {
  const url = new URL(origin);
  if (url.origin === "http://127.0.0.1:4317") return "local";
  if (
    url.protocol === "https:" &&
    /^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/.test(url.hostname) &&
    !url.port
  )
    return "phone";
}
export type ListingIds = { shopId: string; itemId: string };
export function listingIds(raw: string): ListingIds {
  const text = raw.trim();
  const message =
    "Dùng mã SH-12-34 hoặc liên kết HTTPS đầy đủ trên shopee.vn. Với link rút gọn, mở sản phẩm rồi sao chép địa chỉ đầy đủ.";
  let match = /^SH-([1-9]\d{0,18})-([1-9]\d{0,18})$/i.exec(text);
  if (!match) {
    const safe = https.safeParse(text);
    if (!safe.success) throw Error(message);
    const url = new URL(safe.data);
    match =
      /^\/(?:product\/|[^/]+-i\.)([1-9]\d{0,18})[./]([1-9]\d{0,18})\/?$/i.exec(
        url.pathname,
      );
    if (!match || productCode(url) !== "SH-" + match[1] + "-" + match[2])
      throw Error(message);
  }
  const [, shopId, itemId] = match;
  if (
    [shopId, itemId].some((v) => v.length === 19 && v > "9223372036854775807")
  )
    throw Error(message);
  return { shopId, itemId };
}

const errors: Record<string, string> = {
  mismatch: "Shopee trả mã khác yêu cầu. Đã bỏ kết quả.",
  not_configured: "Máy chủ chưa cấu hình App ID và khóa Shopee.",
  denied: "Shopee từ chối truy cập. Kiểm tra quyền Open API.",
  limited: "Shopee đang giới hạn lượt tìm. Hãy thử lại sau.",
  signature: "Kiểm tra khóa, App ID và đồng hồ máy chủ.",
  rejected: "Shopee từ chối truy vấn. Kiểm tra quyền và phiên bản API.",
  unavailable: "Chưa đọc được phản hồi Shopee. Kiểm tra mạng hoặc máy chủ.",
};
export async function loadShopee(
  keyword: string | ListingIds,
  access: ShopeeAccess,
  signal: AbortSignal,
  check = false,
) {
  const host = privateHost(location.origin);
  const remote = access.gateway !== undefined;
  if (
    remote &&
    (location.protocol !== "https:" ||
      !access.gateway ||
      gatewayOrigin(access.gateway) !== access.gateway ||
      !validPairToken(access.token))
  )
    throw Error("Kiểm tra tên miền HTTPS và mã ghép nối.");
  if (!remote && (!host || (host === "phone" && !access.token)))
    throw Error("Hãy ghép nối với máy chủ riêng.");
  const res = await fetch((access.gateway ?? "") + "/api/shopee/offers", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "same-origin",
    cache: "no-store",
    redirect: "error",
    signal,
    headers: {
      "content-type": "application/json",
      ...(remote || host === "phone"
        ? { authorization: "Bearer " + access.token }
        : {}),
    },
    body: JSON.stringify(
      check
        ? { check: true }
        : typeof keyword === "string"
          ? { keyword }
          : keyword,
    ),
  }).catch(() => undefined);
  if (!res) throw Error(errors.unavailable);
  if (res.status === 403)
    throw Error("Kiểm tra lại mã ghép nối và địa chỉ máy chủ.");
  const json = await res.json().catch(() => null);
  if (!res.ok || !Array.isArray(json?.nodes))
    throw Error(errors[json?.error] ?? errors.unavailable);
  const parsed = parseShopee(json.nodes);
  if (
    typeof keyword !== "string" &&
    (json.nodes.length > 1 ||
      parsed.rows.some(
        (r) => r.p.code !== "SH-" + keyword.shopId + "-" + keyword.itemId,
      ))
  )
    throw Error(errors.mismatch);
  return parsed;
}
