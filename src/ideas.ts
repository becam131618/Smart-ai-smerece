import { normalize, type Product } from "./model";
import { assess } from "./research";

export function ideas(products: Product[]) {
  const real = products.filter(
    (p) => p.origin !== "Mẫu" && !p.research?.sample,
  );
  const demo = !real.length;
  const groups = new Map<string, Product[]>();
  for (const p of demo ? products : real) {
    const key = normalize(p.category);
    if (!key || key === "chua phan nhom") continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p);
  }
  const rows = Array.from(groups, ([key, items]) => {
    const scores = items.flatMap((p) =>
      p.research ? [assess(p.research).total] : [],
    );
    const category = items[0].category;
    const name = /gia dung|nha bep/.test(key)
      ? "Nhà Gọn Mỗi Ngày"
      : /cong nghe/.test(key)
        ? "Góc Máy Nhỏ"
        : /doi song/.test(key)
          ? "Tiện Một Chút"
          : /phu kien/.test(key)
            ? "Mang Gì Hôm Nay"
            : ("Góc chọn " + category).slice(0, 80);
    return {
      category,
      name,
      items,
      count: scores.length,
      score: scores.length
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : null,
    };
  }).sort(
    (a, b) =>
      (b.score ?? -1) - (a.score ?? -1) ||
      b.count - a.count ||
      b.items.length - a.items.length,
  );
  return { demo, rows };
}
