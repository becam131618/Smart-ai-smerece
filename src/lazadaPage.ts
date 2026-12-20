import { identify, category } from "./scout";
import { product } from "./model";
import type { Offer } from "./discovery";
export function lazadaLink(raw: unknown, base: string) {
  if (typeof raw !== "string" || !raw.trim()) return;
  try {
    const u = new URL(raw, base);
    if (
      !/^https:\/\/(www\.)?lazada\.vn\/products\/[^/]*-i\d+(?:-s\d+)?\.html$/i.test(
        u.origin + u.pathname,
      ) ||
      u.username ||
      u.password
    )
      return;
    const productLink = u.origin + u.pathname;
    return { productLink, itemId: identify(productLink).code, shopId: "" };
  } catch {
    return;
  }
}
export function parseLazada(nodes: Record<string, unknown>[]) {
  const rows: Offer[] = [];
  const seen = new Set<string>();
  for (const n of nodes) {
    const link = lazadaLink(n.productLink, "https://www.lazada.vn/");
    if (
      !link ||
      seen.has(link.itemId) ||
      typeof n.productName !== "string" ||
      typeof n.imageUrl !== "string"
    )
      continue;
    const parsed = product.safeParse({
      name: n.productName,
      code: link.itemId,
      category: category(n.productName) || "Khác",
      price: n.priceMin,
      photo: n.imageUrl,
      url: link.productLink,
      origin: "Danh mục",
    });
    if (
      !parsed.success ||
      !/^https:\/\/(?:[\w-]+\.)*(?:slatic\.net|lazcdn\.com|lazada\.vn)\//i.test(
        n.imageUrl,
      )
    )
      continue;
    rows.push({
      p: parsed.data,
      sold:
        typeof n.sales === "number" &&
        Number.isSafeInteger(n.sales) &&
        n.sales >= 0
          ? n.sales
          : undefined,
    });
    seen.add(link.itemId);
  }
  return { rows, invalid: nodes.length - rows.length };
}
