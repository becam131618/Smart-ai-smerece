import { get, update } from "idb-keyval";
import { normalize, schema, type Product, type Data } from "./model";
import { seed } from "./seed";
export class StorageConflict extends Error {}
let baseline: string | undefined;
let queue = Promise.resolve();
export const storage = {
  async load() {
    const raw = await get("smart-v1");
    baseline = JSON.stringify(raw);
    return schema.parse(raw ?? seed());
  },
  save(data: Data) {
    const next = schema.parse(data);
    // So sánh và ghi trong cùng giao dịch để thẻ khác không thể chen vào.
    const pending = queue.then(async () => {
      await update("smart-v1", (raw) => {
        if (JSON.stringify(raw) !== baseline) throw new StorageConflict();
        return next;
      });
      baseline = JSON.stringify(next);
    });
    queue = pending.catch(() => {});
    return pending;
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

export function readBudget(query: string) {
  const pricedQuery = normalize(
    query
      .replace(/(\d)[.,](?=\d{3}\b)/g, "$1")
      .replace(/(\d)[.,](\d{1,2})\s*(triệu|trieu|tr)\b/gi, (_, major, minor) =>
        String(Number(major) * 1000000 + Number(minor.padEnd(6, "0"))),
      ),
  );
  const budget = pricedQuery.match(
    /\b(duoi|toi da|ngan sach|khong qua|tam)\s*(?:la )?(\d+)\s*(trieu|tr|nghin|ngan|k|dong|d)?\b/,
  );
  if (budget) {
    const ceiling =
      Number(budget[2]) *
      (budget[3]?.startsWith("tr")
        ? 1000000
        : ["nghin", "ngan", "k"].includes(budget[3])
          ? 1000
          : 1);
    if (Number.isSafeInteger(ceiling) && ceiling > 0)
      return {
        value: { limit: ceiling, strict: budget[1] === "duoi" },
        subject: pricedQuery.replace(budget[0], " ").trim(),
      };
  }
}

export function advise(
  query: string,
  products: Product[],
  previous: Product[] = [],
) {
  const q = normalize(query);
  const budget = readBudget(query);
  if (budget) {
    const {
      value: { limit: ceiling, strict },
      subject,
    } = budget;
    const affordable = products.filter((p) =>
      strict ? p.price < ceiling : p.price <= ceiling,
    );
    const explicit = products.filter((p) =>
      q.split(" ").includes(normalize(p.code)),
    );
    if (/\bsp\d+\b/.test(q) && !explicit.length)
      return { matches: [], reply: "Bạn kiểm tra lại mã sản phẩm nhé." };

    const direct = simulation.recommend(subject, products);
    const focus = direct[0] ?? previous[0];
    const sameType = focus
      ? normalize(focus.name).split(" ").slice(0, 2).join(" ")
      : "";
    const category = products.find((p) =>
      subject.includes(normalize(p.category)),
    )?.category;
    const options = affordable
      .filter((p) =>
        explicit.length
          ? explicit.includes(p)
          : category
            ? p.category === category
            : focus
              ? normalize(p.name).startsWith(sameType)
              : false,
      )
      .sort((a, b) => a.price - b.price);
    if (!focus && !category)
      return {
        matches: [],
        reply: "Với ngân sách này, bạn cần sản phẩm hoặc nhóm hàng nào?",
      };
    return {
      matches: options.slice(0, 3),
      reply: options.length
        ? "Các lựa chọn trong ngân sách của bạn, từ giá thấp đến cao."
        : "Chưa có mẫu phù hợp với mức giá này. Bạn muốn xem nhóm hàng khác hay điều chỉnh ngân sách?",
    };
  }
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

// Keep the original article as a reference even after exploring alternatives.
export function adviseFromArticle(
  query: string,
  products: Product[],
  anchor: Product,
  previous: Product[] = [],
) {
  const sample = (p: Product) => p.origin === "Mẫu" || !!p.research?.sample;
  const pool = products.filter((p) => sample(p) === sample(anchor));
  const q = normalize(query);
  const explicit = pool.some((p) => q.split(" ").includes(normalize(p.code)));
  if (!explicit && /\b(?:sp\d+|sh-\d+-\d+|tk-\d+|ma [a-z]+\d+)\b/.test(q))
    return { matches: [], reply: "Bạn kiểm tra lại mã sản phẩm nhé." };
  const article = /trong bai|tren bai|bai viet|bai dang/.test(q);
  const focus = article ? anchor : (previous[0] ?? anchor);
  const compare = q.includes("so sanh");
  const cheaper = /re hon|dat qua|mac qua|gia cao|bot tien/.test(q);
  const budget = /ngan sach|duoi|toi da|khong qua|tam \d/.test(q);
  if (
    !explicit &&
    !budget &&
    (compare || cheaper || /mau khac|loai khac|thay the/.test(q))
  ) {
    const kind = (p: Product) =>
      normalize(p.name).split(" ").slice(0, 2).join(" ");
    const candidates = pool
      .filter(
        (p) =>
          p.category === focus.category &&
          kind(p) === kind(focus) &&
          p.code !== focus.code &&
          (!cheaper || p.price < focus.price),
      )
      .sort((a, b) => a.price - b.price);
    if (!candidates.length)
      return {
        matches: [],
        reply:
          "Chưa có mẫu cùng loại phù hợp để đối chiếu. Bạn cho mình biết thêm ngân sách nhé.",
      };
    if (compare) {
      const other =
        previous.find((p) => candidates.includes(p)) ?? candidates[0];
      const diff = Math.abs(focus.price - other.price);
      return {
        matches: [focus, other],
        reply: diff
          ? (focus.price < other.price ? focus : other).name +
            " rẻ hơn " +
            diff.toLocaleString("vi-VN") +
            " ₫."
          : "Hai sản phẩm có cùng mức giá.",
      };
    }
    return {
      matches: candidates.slice(0, 2),
      reply: cheaper
        ? "Bạn có thể xem các mẫu cùng loại có giá thấp hơn."
        : "Bạn có thể xem thêm các mẫu cùng loại.",
    };
  }
  if (
    !explicit &&
    !budget &&
    (article ||
      /^(?:mau nay|san pham nay|gia bao nhieu|bao nhieu tien|gui link|toi muon mua|cho minh xin link|con hang)(?: |$)/.test(
        q,
      ))
  ) {
    return {
      matches: [focus],
      reply: /con hang/.test(q)
        ? "Mình chưa xác minh tồn kho. Bạn có thể kiểm tra lại với nhà bán."
        : "Đây là sản phẩm bạn đang xem. Bạn muốn mình tư vấn thêm điều gì?",
    };
  }
  return advise(query, pool, article || !previous.length ? [anchor] : previous);
}
