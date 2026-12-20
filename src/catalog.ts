import { imageFrom } from "./pageInfo";
import Papa from "papaparse";
import { normalize, product, type Product } from "./model";
import { get, set, del } from "idb-keyval";

export function readCSV(text: string) {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", ";", "\t"],
    transformHeader: (h) => normalize(h).replace(/[_-]/g, " "),
    transform: (s) => s.trim(),
  });
  if (
    parsed.errors.length ||
    (parsed.meta.renamedHeaders &&
      Object.keys(parsed.meta.renamedHeaders).length)
  )
    throw Error("CSV lỗi cột hoặc dấu phân cách.");
  return parsed.data;
}
function csvRows(text: string, requireOriginal: boolean) {
  return readCSV(text).map((row) => {
    const read = (...keys: string[]) =>
      keys.map((k) => row[k]).find(Boolean) ?? "";
    const price = read(
      "price",
      "gia",
      "gia ban",
      "gia san pham",
      "product price",
      "sale price",
      "selling price",
    ).replace(/\s|₫|đ|vnd/gi, "");
    const rate = read(
      "commission",
      "commission rate",
      "hoa hong",
      "ty le hoa hong",
    )
      .replace(/%$/, "")
      .replace(",", ".");
    const lifetime = read("lifetime units sold", "tong ban tich luy");
    const previous = read("da ban 7 ngay truoc", "sold previous 7d");
    const current = read("da ban 7 ngay", "sold 7d");
    const end = read("den ngay", "ngay ket thuc", "period end");
    const count = (s: string) => (/^\d+$/.test(s) ? Number(s) : NaN);
    return {
      lifetimeUnitsSold: lifetime ? count(lifetime) : undefined,
      seller:
        read("nha ban", "nha cung cap", "seller", "shop name", "supplier") ||
        undefined,
      sourceUpdatedAt:
        read("nguon cap nhat luc", "source updated at") || undefined,
      weeklySales:
        previous || current || end
          ? { previous: count(previous), current: count(current), end }
          : undefined,
      code: read(
        "code",
        "sku",
        "ma",
        "ma san pham",
        "product id",
        "item id",
        "shop sku",
        "seller sku",
      ).toUpperCase(),
      name: read("name", "ten", "ten san pham", "product name", "item name"),
      category:
        read("category", "nhom", "nganh hang", "danh muc") || "Chưa phân nhóm",
      url: read(
        "url",
        "link",
        "lien ket",
        "link san pham",
        "product link",
        "product url",
        "item url",
        "product detail url",
        ...(requireOriginal ? [] : ["affiliate link"]),
      ),
      photo:
        read(
          "anh",
          "hinh anh",
          "anh san pham",
          "link anh",
          "url anh",
          "hinh anh san pham",
          "photo",
          "image",
          "image url",
          "imageurl",
          "product image",
          "product image url",
          "main image",
          "main image url",
          "item image",
          "image link",
          "link hinh anh",
          "anh dai dien",
          "link anh san pham",
          "hinh",
          "thumbnail",
        ) || undefined,
      price: /^(?:\d+|\d{1,3}(?:[.,]\d{3})+)$/.test(price)
        ? Number(price.replace(/[.,]/g, ""))
        : NaN,
      feedCommission: !rate
        ? undefined
        : /^\d+(?:\.\d+)?$/.test(rate)
          ? Number(rate)
          : NaN,
      origin: ["mau", "demo", "sample"].includes(
        normalize(read("nguon", "origin")),
      )
        ? "Mẫu"
        : "Danh mục",
    };
  });
}

export function catalogPhoto(row: unknown) {
  if (!row || typeof row !== "object" || Array.isArray(row)) return row;
  const data = row as Record<string, unknown>;
  const photo = imageFrom([
    data.photo,
    data.imageUrl,
    data.image_url,
    data.image,
    data.images,
    data.imageLink,
    data.image_link,
    data.product_image,
    data.productImage,
    data.thumbnail,
    data.thumbnailUrl,
  ]);
  return { ...data, photo };
}

export function parseCatalog(
  text: string,
  requireOriginal = false,
  counters?: Map<string, number>,
) {
  const input = text.trim();
  const raw: unknown = input.startsWith("[")
    ? JSON.parse(input)
    : csvRows(text.replace(/^[\r\n]+|[\r\n]+$/g, ""), requireOriginal);
  if (!Array.isArray(raw) || !raw.length || raw.length > 1000)
    throw Error("Danh mục cần từ 1 đến 1.000 dòng.");
  const items: Product[] = [];
  const codes = new Set<string>();
  for (const row of raw) {
    const result = product.safeParse(catalogPhoto(row));
    if (!result.success || codes.has(result.data.code)) continue;
    codes.add(result.data.code);
    if (counters && row.lifetimeUnitsSold != null) {
      const n = row.lifetimeUnitsSold;
      if (!Number.isSafeInteger(n) || n < 0 || !result.data.sourceUpdatedAt)
        throw Error(
          "Tổng bán tích lũy cần số nguyên không âm và thời điểm nguồn cập nhật có múi giờ.",
        );
      counters.set(result.data.code, n);
    }
    items.push({
      ...result.data,
      affiliate: undefined,
      origin: result.data.origin === "Mẫu" ? "Mẫu" : "Danh mục",
    });
  }
  if (!items.length)
    throw Error("Không có sản phẩm hợp lệ. Kiểm tra mã, tên, giá và liên kết.");
  return { items, invalid: raw.length - items.length };
}
export const rateOf = (p: Product) =>
  p.research?.commission ?? p.feedCommission;
export function snapshot(items: Product[]) {
  return {
    time: Date.now(),
    rows: items.map((p) => ({ code: p.code, price: p.price, rate: rateOf(p) })),
  };
}
type Snapshot = ReturnType<typeof snapshot>;
export function compare(items: Product[], previous?: Snapshot) {
  const old = new Map(previous?.rows.map((r) => [r.code, r]));
  return items.flatMap((p) => {
    const before = old.get(p.code);
    const rate = rateOf(p);
    const priceChanged = before && p.price !== before.price;
    const rateChanged = before && rate !== before.rate;
    if (!previous || (before && !priceChanged && !rateChanged)) return [];
    const format = (n?: number) => (n == null ? "chưa rõ" : n + "%");
    const changes = !before
      ? ["Mới xuất hiện"]
      : [
          priceChanged
            ? "Giá " +
              before.price.toLocaleString("vi-VN") +
              " → " +
              p.price.toLocaleString("vi-VN") +
              " ₫"
            : "",
          rateChanged
            ? "Hoa hồng " + format(before.rate) + " → " + format(rate)
            : "",
        ].filter(Boolean);
    return [{ p, changes }];
  });
}
const historyKey = "smart-scout-history-v1";
type Entry = { source: string; data: Snapshot };
export const clearHistory = () => del(historyKey);
export async function track(
  source: string,
  items: Product[],
  signal: AbortSignal,
) {
  const history: Entry[] = (await get(historyKey)) ?? [];
  const previous = history.find((x) => x.source === source)?.data;
  if (!signal.aborted)
    await set(
      historyKey,
      [
        { source, data: snapshot(items) },
        ...history.filter((x) => x.source !== source),
      ].slice(0, 10),
    );
  return { time: previous?.time, changes: compare(items, previous) };
}
