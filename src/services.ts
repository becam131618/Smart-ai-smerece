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

export function advise(
  query: string,
  products: Product[],
  previous: Product[] = [],
) {
  const q = normalize(query);
  const cheap = /dat qua|mac qua|re hon|gia cao|bot tien/.test(q);
  const compare = q.includes("so sanh");
  const other = cheap || /thay the|mau khac|loai khac/.test(q);
  const direct = simulation.recommend(query, products);
  const first = direct[0] ?? previous[0];
  let matches = direct;
  let reply = "Mình đề xuất các lựa chọn sau.";
  if (/\bsp\d+\b/.test(q) && !direct.length)
    return { matches: [], reply: "Bạn kiểm tra lại mã sản phẩm nhé." };
  if (first && (other || compare)) {
    const alternatives = products
      .filter(
        (p) =>
          p.category === first.category &&
          p.code !== first.code &&
          (!cheap || p.price < first.price),
      )
      .sort((a, b) => a.price - b.price);
    const second =
      direct[1] ??
      (direct.length && previous[0]?.code !== first.code
        ? previous[0]
        : previous[1]) ??
      alternatives[0];
    if (compare && second) {
      matches = [first, second];
      const diff = Math.abs(first.price - second.price);
      reply = diff
        ? (first.price < second.price ? first : second).name +
          " rẻ hơn " +
          diff.toLocaleString("vi-VN") +
          " ₫."
        : "Hai sản phẩm có cùng mức giá.";
    } else {
      matches = alternatives.slice(0, 2);
      reply = matches.length
        ? cheap
          ? "Để tiết kiệm, bạn có thể xem các mặt hàng giá thấp hơn cùng nhóm."
          : "Bạn có thể cân nhắc các mặt hàng khác cùng nhóm."
        : "Kho chưa có lựa chọn phù hợp khác trong nhóm này.";
    }
  } else if (!direct.length) {
    if (/gia|link|lien ket|mau nay|san pham nay/.test(q))
      matches = previous.slice(0, 1);
    if (!matches.length)
      reply = "Bạn cho mình biết tên, nhóm hoặc mã sản phẩm nhé.";
  }
  return { reply, matches };
}
