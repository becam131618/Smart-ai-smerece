import { get, set } from "idb-keyval";
import { normalize, schema, type Product, type Data } from "./model";
import { seed } from "./seed";
export const storage = {
  async load() {
    return schema.parse((await get("smart-v1")) ?? seed());
  },
  save(data: Data) {
    return set("smart-v1", schema.parse(data));
  },
};
export const money = (p: Product) => p.price.toLocaleString("vi-VN") + " ₫";
export interface SalesAdapter {
  recommend(query: string, products: Product[]): Product[];
}
export const simulation: SalesAdapter = {
  recommend(query, products) {
    const q = normalize(query);
    const exact = products.filter((p) =>
      q.split(" ").includes(normalize(p.code)),
    );
    if (exact.length) return exact;
    if (/\bsp\d+\b/.test(q)) return [];
    const scores = products
      .map((p) => {
        const name = normalize(p.name);
        const words = name
          .split(" ")
          .filter((w) => w && q.split(" ").includes(w));
        return {
          p,
          score:
            name && q.includes(name)
              ? 100 + name.length
              : words.length * 3 + (q.includes(normalize(p.category)) ? 2 : 0),
        };
      })
      .filter((x) => x.score);
    return scores
      .sort((a, b) => b.score - a.score || a.p.price - b.p.price)
      .map((x) => x.p)
      .slice(0, 2);
  },
};
