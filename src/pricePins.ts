import { get, update } from "idb-keyval";
import { product, publicHttps, type Product } from "./model";
import { identify } from "./marketIdentity";
import { listingAddress } from "./shopeePage";
import { z } from "zod";
import type { PublicBatch } from "./publicMarket";

const key = "smart-public-price-pins-v1";
const pinSchema = z
  .object({
    p: product
      .pick({ code: true, name: true, category: true, price: true })
      .extend({ url: publicHttps, photo: publicHttps }),
    at: z.number().int().nonnegative(),
  })
  .refine(({ p }) => {
    const { market, code } = identify(p.url);
    if (
      (market !== "Shopee" && market !== "Lazada") ||
      !code ||
      code !== p.code
    )
      return false;
    const link = listingAddress(market, p.url);
    return link && !link.short && link.url === p.url;
  });
export type PricePin = z.infer<typeof pinSchema>;
const list = z.array(pinSchema).max(5);
export function pinOf(p: Product, at: number) {
  const { code, market } = identify(p.url);
  if (market !== "Shopee" && market !== "Lazada")
    throw Error("Chỉ theo dõi Shopee và Lazada.");
  return pinSchema.parse({
    p: { ...p, code, url: listingAddress(market, p.url)?.url },
    at,
  });
}
export function editPins(old: PricePin[], pin: PricePin, remove: boolean) {
  const rest = old.filter((v) => v.p.code !== pin.p.code);
  if (remove) return rest;
  if (rest.length >= 5)
    throw Error("Đã đủ 5 sản phẩm. Hãy bỏ một mục trước khi lưu thêm.");
  return [pin, ...rest];
}
export const loadPins = async () => list.parse((await get(key)) ?? []);
export async function savePin(pin: PricePin, remove = false) {
  let next: PricePin[] = [];
  await update<PricePin[]>(key, (old) => {
    next = editPins(list.parse(old ?? []), pin, remove);
    return next;
  });
  return next;
}

export function comparePrice(before: number, after: number) {
  const delta = after - before;
  const format = (n: number) => n.toLocaleString("vi-VN");
  const note =
    delta === 0
      ? "Giá không đổi"
      : (delta > 0 ? "Tăng " : "Giảm ") + format(Math.abs(delta)) + " ₫";
  return note + " · " + format(before) + " → " + format(after) + " ₫";
}

export async function checkPins(
  pins: PricePin[],
  read: (market: "Shopee" | "Lazada", url: string) => Promise<PublicBatch>,
) {
  const checked = list.min(1).parse(pins);
  const results = await Promise.allSettled(
    checked.map(({ p }) =>
      read(identify(p.url).market === "Shopee" ? "Shopee" : "Lazada", p.url),
    ),
  );
  const batches: PublicBatch[] = [];
  const warnings: string[] = [];
  for (const [i, { p }] of checked.entries()) {
    const result = results[i];
    const label = p.code + " · ";
    if (result.status === "rejected") {
      warnings.push(label + "Chưa đọc được giá. Vẫn giữ mốc đã lưu.");
      continue;
    }
    const batch = result.value;
    const row = batch.rows.find((r) => identify(r.p.url).code === p.code);
    if (batch.unavailable.includes(p.code))
      warnings.push(label + "Nguồn báo hết hàng hoặc ngừng bán.");
    else if (row) {
      warnings.push(label + comparePrice(p.price, row.p.price));
    } else {
      warnings.push(label + "Không khớp mã sản phẩm.");
      continue;
    }
    const available = !batch.unavailable.includes(p.code) && row;
    batches.push({
      ...batch,
      source: batch.source + " · " + p.code,
      rows: available ? [available] : [],
    });
  }
  if (!batches.length)
    throw Error(warnings.join(" ") + " Thử mở nguồn trong Safari.");
  return { batches, warnings };
}
