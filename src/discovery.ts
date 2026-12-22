import { salesSignal } from "./marketEvidence";
import { normalize, type Product } from "./model";
import { rateOf } from "./catalog";
import { identify } from "./scout";
import { assess } from "./research";

// These are research subjects only. No item, supplier or demand is seeded.
const topics = {
  "Gia dụng": [
    "Máy lọc không khí",
    "Quạt điện",
    "Máy điều hòa không khí",
    "Máy hút bụi",
    "Nồi chiên không dầu",
    "Nồi cơm điện",
    "Máy xay sinh tố",
    "Bếp từ",
    "Máy lọc nước",
    "Máy pha cà phê",
  ],
  "Công nghệ": [
    "Tai nghe",
    "Bàn phím máy tính",
    "Chuột máy tính",
    "Đồng hồ thông minh",
    "Điện thoại thông minh",
    "Máy tính bảng",
    "Máy đọc sách",
    "Loa",
    "Máy ảnh kỹ thuật số",
    "Máy chiếu",
  ],
  "Làm đẹp": [
    "Kem chống nắng",
    "Son môi",
    "Nước hoa",
    "Dầu gội",
    "Mỹ phẩm",
    "Kem dưỡng ẩm",
    "Máy sấy tóc",
  ],
  "Thể thao": [
    "Xe đạp",
    "Giày thể thao",
    "Vợt cầu lông",
    "Ván trượt",
    "Máy chạy bộ",
    "Bóng rổ",
  ],
  "Thời trang": [
    "Kính râm",
    "Ba lô",
    "Áo khoác",
    "Túi xách",
    "Áo thun",
    "Quần jeans",
    "Đồng hồ đeo tay",
  ],
};
const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");

export function parseRequest(raw: string) {
  const input = raw.normalize("NFC").trim().replace(/\s+/g, " ");
  if (/https?:|@|\d{9,}|[|<>]/i.test(input))
    throw Error(
      "Chỉ nhập từ khóa hàng hóa và tiêu chí, không nhập thông tin liên hệ hay liên kết.",
    );
  const text = fold(input);
  const salesOnly =
    /\b(?:co )?(?:luot ban|so ban|luong ban) (?:dang )?tang(?: truong)?\b/.exec(
      text,
    );
  const marketplace =
    /\b(shopee|lazada|tik\s?tok(?: shop)?|tiki|droppii)\b/.exec(text);
  const market =
    marketplace?.[1].replace(/tik\s?tok(?: shop)?/, "tiktok shop") ?? "";
  const price =
    /\b(?:gia )?(duoi|toi da|khong qua)\s*(\d+(?:[.,]\d+)*)\s*(trieu|tr|k|nghin|ngan|dong|d|₫|vnd)?(?=\s|,|$)/.exec(
      text,
    );
  const rate = /\bhoa hong\s*(tren|tu|toi thieu)?\s*(\d+(?:[.,]\d+)?)\s*%/.exec(
    text,
  );
  const scale = /^(trieu|tr)$/.test(price?.[3] ?? "")
    ? 1e6
    : /^(k|ngan|nghin)$/.test(price?.[3] ?? "")
      ? 1e3
      : 1;
  const amount = price?.[2] ?? "";
  const limit = price
    ? Number(
        scale === 1 ? amount.replace(/[.,]/g, "") : amount.replace(",", "."),
      ) * scale
    : undefined;
  const minimum = rate ? Number(rate[2].replace(",", ".")) : undefined;
  if (
    (limit !== undefined &&
      (!Number.isSafeInteger(limit) ||
        limit <= 0 ||
        (scale === 1 && !/^(\d+|\d{1,3}([.,]\d{3})+)$/.test(amount)))) ||
    (minimum ?? 0) > 100
  )
    throw Error("Kiểm tra giá bằng đồng và hoa hồng từ 0 đến 100%.");
  const parts = [
    marketplace,
    salesOnly,
    price,
    rate,
    ...text.matchAll(
      /\b(?:hay tim|tim kiem|tim|cho toi|giup toi|giup minh|cho minh|san pham|mat hang|dang tang truong|dang hot|tiem nang|xu huong|gia ban|tren san|tren|tai(?= (?:shopee|lazada|tik|tiki|droppii))|va|voi|co gia)\b/g,
    ),
  ];
  const chars = input.split("");
  for (const part of parts)
    if (part && part.index !== undefined)
      chars.fill(" ", part.index, part.index + part[0].length);
  const term = chars
    .join("")
    .replace(/[,;:!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (
    term.includes("%") ||
    /\b(duoi|hoa hong|toi da|khong qua)\b/.test(fold(term))
  )
    throw Error("Thử cách viết “tai nghe dưới 500k, hoa hồng từ 10%”.");
  const group = Object.keys(topics).find(
    (g) => normalize(g) === normalize(term).replace(/^do /, ""),
  ) as keyof typeof topics | undefined;
  return {
    term: group ?? term,
    market,
    salesOnly: !!salesOnly,
    max:
      limit === undefined ? undefined : limit - Number(price?.[1] === "duoi"),
    minimum,
    strict: rate?.[1] === "tren",
    titles: group
      ? topics[group]
      : term
        ? [term]
        : Object.values(topics).flat(),
  };
}
export type RequestFilters = ReturnType<typeof parseRequest>;

export type Signal = {
  title: string;
  before: number;
  now: number;
  growth: number;
  end: string;
};
const day = 86400000;
export function interest(
  title: string,
  views: Record<string, number | null>,
  time: number,
): Signal | undefined {
  // UTC pageviews may be a day or two late. Never count an incomplete day or impute zeros.
  const date = (i: number) =>
    new Date(time - i * day).toISOString().slice(0, 10);
  const offset = [1, 2, 3].find((i) => views[date(i)] != null);
  if (offset === undefined) return;
  const totals = [0, 0];
  for (let i = 0; i < 14; i++) {
    const value = views[date(i + offset)];
    if (value == null || !Number.isSafeInteger(value) || value < 0) return;
    totals[Math.floor(i / 7)] += value;
  }
  const [now, before] = totals;
  if (before < 30 || now - before < 10 || now * 10 < before * 11) return;
  return {
    title,
    before,
    now,
    growth: Math.round(((now - before) * 100) / before),
    end: date(offset),
  };
}

export type Offer = {
  timeline?: import("./liveHistory").Point[];
  topic?: string;
  publicTerms?: { inStock: boolean; validUntil?: number };
  p: Product;
  source?: string;
  sourceId?: string;
  salesSource?: string;
  change?: string;
  shopee?: { max: number; ends?: number; offerLink?: string };
  sold?: number;
  rating?: number;
  reviews?: number;
};
export function shortlist(
  offers: Offer[],
  stock: Product[],
  q: RequestFilters,
  at = Date.now(),
) {
  const known = new Set(
    stock.filter((p) => p.url).map((p) => identify(p.url).key),
  );
  const codes = new Set(stock.map((p) => p.code));
  const valid = offers.filter(({ p }) => {
    if (!p.url || p.origin === "Mẫu" || p.research?.sample) return false;
    if (q.market && normalize(identify(p.url).market) !== q.market)
      return false;
    const rate = rateOf(p);
    if (
      q.minimum != null &&
      (rate == null || (q.strict ? rate <= q.minimum : rate < q.minimum))
    )
      return false;
    if (q.max != null && p.price > q.max) return false;
    const text = normalize(
      [p.name, p.category, p.seller, p.research?.supplier].join(" "),
    );
    return normalize(q.term)
      .split(" ")
      .every((word) => text.includes(word));
  });
  return valid
    .filter(({ p }) => {
      const key = identify(p.url).key;
      if (known.has(key)) return false;
      known.add(key);
      return true;
    })
    .map((offer) => {
      const p = offer.p;
      // Different merchants may reuse a SKU. Keep their links distinct and show both codes.
      let suffix = 1;
      let code = p.code;
      while (codes.has(code)) code = p.code + "-" + ++suffix;
      codes.add(code);
      const sales = salesSignal(p.weeklySales, at);
      const r = p.research;
      const rising = !!r && r.before > 0 && r.now > r.before;
      return {
        ...offer,
        p: code === p.code ? p : { ...p, code, supplierCode: p.code },
        originalCode: p.code,
        sales,
        rising,
        score: r ? assess(r) : undefined,
      };
    })
    .filter((row) => !q.salesOnly || row.sales?.qualified)
    .sort(
      (a, b) =>
        Number(!!b.sales?.qualified) - Number(!!a.sales?.qualified) ||
        (b.sales?.qualified ? b.sales.delta : 0) -
          (a.sales?.qualified ? a.sales.delta : 0) ||
        Number(b.rising) - Number(a.rising) ||
        (b.score?.total ?? -1) - (a.score?.total ?? -1) ||
        (b.sold ?? -1) - (a.sold ?? -1) ||
        (b.reviews ?? -1) - (a.reviews ?? -1) ||
        a.p.price - b.p.price,
    );
}

export type Candidate = ReturnType<typeof shortlist>[number];
