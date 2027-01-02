import { z } from "zod";
import { createHash } from "node:crypto";
import { request } from "./discovery.ts";
import { normalize } from "./catalog.ts";
import { readBounded } from "./public-listings.ts";
import { checkStructure } from "./market-html.ts";

export const sourceTool = {
  id: "market.open-prices",
  version: 1,
  staff: 1,
  kind: "market",
  automatic: false,
  permissions: ["tools.use", "finance.read"],
  timeout: 10000,
  maxRows: 100,
  scope: "Giá bán lẻ công khai · Open Food Facts · ODbL",
  approval: "human",
  endpoint:
    "https://prices.openfoodfacts.org/api/v1/prices?order_by=-id&size=100",
  agent:
    "AI-Business-Studio/03A (https://github.com/becam131618/Smart-ai-smerece)",
} as const;
export const keyword = request.shape.keyword
  .min(2)
  .refine((s) => normalize(s).length >= 2);
const label = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .refine(
    (s) =>
      !/[<>@\p{Cc}]|:\/\/|^(?:[=+\-]|www\.)/iu.test(s) &&
      !/token|secret|password|api[_ -]?key|ignore previous|bo qua chi thi|system prompt|mat khau/iu.test(
        normalize(s),
      ),
  );
const amount = z.number().positive().max(999999999999).multipleOf(0.01);
const code = z.string().regex(/^[A-Za-z0-9_.-]{1,64}$/);
const day = z.iso
  .date()
  .refine((s) => s <= new Date().toISOString().slice(0, 10));
const fields = z
  .object({
    product: code,
    store: code.nullable(),
    name: label,
    supplier: label,
    variant: label.nullable(),
    pack: label,
    unit: label.nullable(),
    category: label.nullable(),
    brand: label.nullable(),
    region: label.nullable(),
    price: amount,
    currency: z.enum(["VND", "EUR", "USD", "GBP", "CAD", "CHF", "AUD"]),
    observed: day,
    proof: label,
    terms: label.nullable(),
    list: amount.nullable(),
  })
  .refine(
    (v) =>
      (v.currency !== "VND" ||
        [v.price, v.list ?? 0].every(Number.isInteger)) &&
      (!v.list || v.list >= v.price),
  );
type Data = z.infer<typeof fields>;
function profile(
  data: Data,
  source: "open-prices" | "user",
  url: string,
  ref: string,
) {
  const optional = [
    "variant",
    "category",
    "brand",
    "region",
    "store",
    "terms",
    "unit",
    "list",
  ] as const;
  const missing = [
    ...optional.filter((k) => !data[k]),
    "stock",
    "sales",
    "rating",
    "reviews",
    "commission",
    "affiliateEligibility",
  ];
  const method = source === "user" ? "declared" : "published";
  const row = {
    ...data,
    source,
    url,
    ref,
    method,
    adapter: 1,
    missing,
    verifiedAt: null,
    restriction:
      source === "user"
        ? "Nội bộ · chưa xác minh"
        : "Open Prices · Open Food Facts · ODbL · tham khảo",
    status: source === "user" ? "manual" : "HTTP 200",
  };
  return {
    ...row,
    checksum: createHash("sha256").update(JSON.stringify(row)).digest("hex"),
  };
}
export type Profile = ReturnType<typeof profile>;
export function manual(values: Record<string, string>) {
  const url = new URL(values.url);
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.href.includes("%") ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,24}$/.test(url.hostname) ||
    /\.(local|internal|localhost)$/.test(url.hostname) ||
    url.href.length > 350 ||
    /token|secret|password|api[_-]?key|%40/i.test(decodeURIComponent(url.href))
  )
    throw Error("url");
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(values.price)) throw Error("price");
  const row = fields.parse({
    ...values,
    price: Number(values.price),
    store: values.store || null,
    variant: values.variant || null,
    terms: values.terms || null,
    category: values.category || null,
    brand: null,
    region: values.region ? z.literal("VN").parse(values.region) : null,
    list: null,
    unit: values.unit || null,
  });
  return profile(row, "user", url.href, row.product);
}
const positive = z.number().int().positive();
const published = z.object({
  id: positive,
  product_code: z.string().regex(/^\d{8,14}$/),
  type: z.literal("PRODUCT"),
  duplicate_of: z.null(),
  price_is_discounted: z.literal(false),
  price: amount,
  date: day,
  currency: z.string(),
  product_id: positive,
  location_id: positive,
  price_per: z.string().nullable(),
  product: z.object({
    id: positive,
    code: z.string(),
    product_name: label,
    quantity: label,
    brands: label.nullable(),
    categories_tags: z.array(z.string()),
  }),
  location: z.object({
    id: positive,
    osm_name: label,
    osm_address_country_code: z.string().nullable(),
  }),
});
export function fromPrice(value: unknown) {
  const d = published.parse(value);
  if (
    d.product.code !== d.product_code ||
    d.product.id !== d.product_id ||
    d.location.id !== d.location_id
  )
    throw Error("identity");
  return profile(
    fields.parse({
      product: d.product_code,
      store: String(d.location_id),
      name: d.product.product_name,
      supplier: d.location.osm_name,
      variant: null,
      pack: d.product.quantity,
      unit: d.price_per,
      category: d.product.categories_tags.at(-1) ?? null,
      brand: d.product.brands,
      region: d.location.osm_address_country_code,
      price: d.price,
      currency: d.currency,
      observed: d.date,
      proof: "Open Prices #" + d.id,
      terms: null,
      list: null,
    }),
    "open-prices",
    "https://prices.openfoodfacts.org/api/v1/prices/" + d.id,
    String(d.id),
  );
}
export async function parsePrices(res: Response) {
  if (
    res.ok &&
    res.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json"
  ) {
    await res.body?.cancel();
    throw Error("mime");
  }
  const text = await readBounded(res);
  checkStructure(text);
  const data = z
    .object({ items: z.array(z.unknown()).max(sourceTool.maxRows) })
    .parse(JSON.parse(text));
  const seen = new Set<string>(),
    rows: Profile[] = [];
  for (const item of data.items) {
    try {
      const row = fromPrice(item);
      if (!seen.has(row.ref)) {
        seen.add(row.ref);
        rows.push(row);
      }
    } catch {
      continue;
    }
  }
  if (data.items.length && !rows.length) throw Error("invalidSource");
  return rows;
}
export function matchPrices(rows: Profile[], word: string) {
  const term = normalize(keyword.parse(word));
  return rows
    .filter((r) =>
      normalize([r.name, r.category, r.brand, r.product].join(" ")).includes(
        term,
      ),
    )
    .slice(0, 20);
}
