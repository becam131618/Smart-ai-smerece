import type { Order } from "./business";
import type { Product } from "./model";
import { identify } from "./scout";

export const itemKey = (p: Product) => p.code + " · " + p.name;

// Prefer the marketplace identity over the editable stock title.
export function productId(p: Product) {
  return (p.url && identify(p.url).code) || "LOCAL:" + p.code;
}
export function orderIndex(products: Product[]) {
  const labels = new Map(products.map((p) => [itemKey(p), p]));
  const ids = new Map<string, Product | undefined>();
  for (const p of products) {
    if (p.origin === "Mẫu" || p.research?.sample) continue;
    const id = productId(p);
    ids.set(id, ids.has(id) ? undefined : p);
  }
  function find(o: Order) {
    if (o.productId) return ids.get(o.productId);
    if (o.source) return undefined;
    return labels.get(o.item);
  }
  function label(o: Order) {
    const p = find(o);
    const title = p ? itemKey(p) : o.item;
    return [
      title,
      o.source && !o.productId && "Đơn " + o.ref,
      !p && o.productId,
      o.variantId && "Phân loại " + o.variantId,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  return { find, label, labels };
}
