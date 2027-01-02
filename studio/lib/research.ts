import { z } from "zod";
import { keyword, type Profile } from "./observations.ts";
import { tool } from "./execution.ts";

export const units = {
  idea: "đặc điểm sản phẩm",
  quote: "giá khai báo VND",
  views: "lượt xem",
  rank: "hạng năm",
  index: "quan tâm 0–100",
  search: "lượt tìm",
  content: "bài viết",
  engagement: "tương tác",
  sold: "sản phẩm bán",
  reviews: "đánh giá",
  sellers: "nhà bán",
};
const day = z.iso.date();
const name = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .,:/_()-]*$/u)
  .refine(
    (s) =>
      !/secret|token|password|api[_ -]?key|ignore previous|system prompt|mật khẩu/i.test(
        s,
      ),
  );
export const productFields = {
  distinction: "Điểm độc đáo",
  use: "Công dụng",
  problem: "Vấn đề khách hàng",
  audience: "Khách hàng mục tiêu",
  contentIdea: "Ý tưởng nội dung",
  supplier: "Nguồn hàng",
  terms: "Điều kiện Affiliate",
  risk: "Rủi ro",
};
export const notes = z
  .strictObject({
    ...Object.fromEntries(
      Object.keys(productFields).map((k) => [k, name.optional()]),
    ),
    price: z.number().int().positive().max(1e12).optional(),
    cost: z.number().int().positive().max(1e12).optional(),
    commission: z.number().min(0).max(100).optional(),
    benchmark: z.number().positive().max(1e9).optional(),
  })
  .and(z.record(z.string(), z.union([z.string(), z.number()])));
const series = z.strictObject({
  revision: z.literal(2).optional(),
  notes: notes.optional(),
  ref: z.uuid().optional(),
  term: name,
  metric: z.enum(Object.keys(units) as (keyof typeof units)[]),
  source: name,
  basis: name,
  start: day,
  values: z.array(z.number().int().min(0).max(1e9).nullable()).min(1).max(730),
});
type Series = z.infer<typeof series>;
const shift = (d: string, n: number) =>
  new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
export const signals = z
  .strictObject({
    category: keyword,
    country: z.literal("VN"),
    days: z.union([z.literal(7), z.literal(30), z.literal(90), z.literal(365)]),
    published: day.nullable(),
    asOf: day,
    series: z.array(series).min(1).max(12),
  })
  .refine(
    (x) =>
      (!x.published || x.published <= x.asOf) &&
      x.series.every((s) => {
        const end = shift(s.start, s.values.length - 1);
        return (
          end <= (x.published ?? x.asOf) &&
          (s.metric === "idea"
            ? s.values.length === 1 && s.values[0] === null
            : s.values.some((v) => v !== null)) &&
          (s.metric !== "index" ||
            s.values.every((v) => v === null || v <= 100)) &&
          (s.metric !== "rank" ||
            (s.values.length === 1 &&
              s.start.endsWith("-01-01") &&
              s.start.slice(0, 4) < x.asOf.slice(0, 4) &&
              !!s.values[0]))
        );
      }) &&
      Buffer.byteLength(JSON.stringify(x)) <= 6000,
  );
export type Signals = z.infer<typeof signals>;
export const reportTool = {
  ...tool("market")!,
  id: "market.report",
  name: "Nghiên cứu tín hiệu Việt Nam",
  description: "Sàng lọc tín hiệu Việt Nam trong 7, 30 hoặc 90 ngày",
  automatic: false,
  input: signals,
  output: z.string().min(1).max(2000),
  source: "user",
  approval: "human",
} as const;

// Each line represents a single exported series with its own calibration.
export function importSeries(
  category: string,
  days: number,
  published: string,
  lines: string,
  asOf: string,
) {
  const rows = z
    .string()
    .max(6000)
    .parse(lines)
    .normalize("NFC")
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [term, metric, source, basis, date, raw, ...extra] = line
        .split(";")
        .map((v) => v.trim());
      if (!raw || extra.length) throw Error("format");
      const values = raw.split(",").map((v) =>
        v === "?"
          ? null
          : z
              .string()
              .regex(/^\d{1,10}$/)
              .transform(Number)
              .parse(v.trim()),
      );
      return {
        term,
        metric,
        source,
        basis,
        start: metric === "rank" ? date + "-01-01" : date,
        values,
      };
    });
  return signals.parse({
    country: "VN",
    category,
    days,
    published: published || null,
    series: rows,
    asOf,
  });
}
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
function compare(values: (number | null)[], n: number) {
  const tail = values.slice(-2 * n);
  if (tail.length !== 2 * n || tail.some((v) => v === null)) return null;
  const previous = sum((tail as number[]).slice(0, n)) / n,
    current = sum((tail as number[]).slice(n)) / n;
  return {
    previous,
    current,
    direction:
      current === previous ? "ổn định" : current > previous ? "tăng" : "giảm",
  };
}
export const periods = [7, 30, 90] as const;
export function windowOf(s: Series, asOf: string, n: number) {
  const offset = Math.round(
    (Date.parse(asOf) - Date.parse(s.start)) / 86400000,
  );
  if (s.metric === "rank" || offset < 0 || !periods.some((p) => p === n))
    return null;
  const first = Math.max(0, offset - n + 1);
  const points = s.values.slice(first, offset + 1);
  const present = points.filter((v): v is number => v !== null);
  if (!present.length && !(s.metric === "idea" && points.length === 1))
    return null;
  const full = present.length === n;
  const half = Math.floor(n / 2);
  // Seven days uses days 1–3 vs 5–7. All comparisons stay inside the requested window.
  const trend = full
    ? compare([...points.slice(0, half), ...points.slice(-half)], half)
    : null;
  return {
    start: shift(s.start, first),
    end: shift(s.start, first + points.length - 1),
    values: points,
    count: present.length,
    mean: present.length ? sum(present) / present.length : null,
    trend,
    full,
  };
}
function assess(s: Series, x: Signals) {
  if (s.revision === 2) {
    const w = windowOf(s, x.asOf, x.days);
    return {
      ...s,
      ...w,
      values: w?.values ?? [],
      end: w?.end ?? "",
      trend: w?.trend ?? null,
      repeat: false,
      stale: !w,
      count: w?.count ?? 0,
    };
  }
  const annual = s.metric === "rank",
    end = annual
      ? s.start.slice(0, 4) + "-12-31"
      : shift(s.start, s.values.length - 1);
  const stale = annual || end < shift(x.asOf, -7);
  const trend = annual ? null : compare(s.values, x.days);
  const sameSeason =
    x.days <= 90 && s.values.length >= 365 + 2 * x.days
      ? compare(s.values.slice(0, -365), x.days)
      : null;
  const repeat =
    trend &&
    sameSeason &&
    trend.direction !== "ổn định" &&
    sameSeason.direction === trend.direction;
  return {
    ...s,
    end,
    trend,
    repeat,
    stale,
    count: s.values.filter((v) => v !== null).length,
  };
}
export function analyse(x: Signals, mode: string) {
  const unique = new Map<string, Series>();
  let conflict = false;
  for (const s of x.series) {
    if (s.revision === 2 && !windowOf(s, x.asOf, x.days)) continue;
    const id = JSON.stringify(
      [s.term, s.metric, s.source, s.basis].map((v) => v.toLowerCase()),
    );
    const old = unique.get(id);
    if (
      old &&
      (s.revision === 2
        ? JSON.stringify(windowOf(old, x.asOf, x.days)) !==
          JSON.stringify(windowOf(s, x.asOf, x.days))
        : old.start !== s.start ||
          JSON.stringify(old.values) !== JSON.stringify(s.values))
    )
      conflict = true;
    else unique.set(id, s);
  }
  const rows = [...unique.values()].map((s) => assess(s, x));
  for (const a of rows)
    if (
      rows.some(
        (b) =>
          a.term.toLowerCase() === b.term.toLowerCase() &&
          a.metric === b.metric &&
          a.end === b.end &&
          a.trend &&
          b.trend &&
          a.trend.direction !== b.trend.direction,
      )
    )
      conflict = true;
  const affiliate = mode === "Affiliate";
  const current = x.series[0].revision === 2;
  const candidates = current
    ? rows
    : rows.filter(
        (s) =>
          !s.stale &&
          s.trend?.direction === "tăng" &&
          (affiliate
            ? ["index", "search", "engagement", "content"]
            : ["index", "search", "sold"]
          ).includes(s.metric),
      );
  const quality = conflict
    ? "Mâu thuẫn · đối chiếu lại nguồn"
    : rows.every((r) => r.stale)
      ? "Tư liệu lịch sử · cần cập nhật"
      : candidates.length
        ? "Tham khảo · chưa xác minh độc lập"
        : "Chưa đủ căn cứ đề xuất";
  const next = affiliate
    ? "Kiểm tra tệp khách, nội dung, chương trình và hoa hồng theo tài khoản"
    : "Tìm báo giá, kiểm tra vốn, tồn kho và rủi ro nhà cung cấp";
  const leads = conflict ? [] : [...new Set(candidates.map((r) => r.term))];
  const text = [
    x.category,
    mode,
    "VN",
    quality,
    leads.length
      ? (current ? "Ứng viên cần xác minh: " : "Tín hiệu tăng cần khảo sát: ") +
        leads.join(", ")
      : "Chưa có cơ hội hiện tại đủ căn cứ",
    next,
  ].join(" · ");
  return {
    quality,
    rows,
    leads,
    conflict,
    next,
    text: reportTool.output.parse(text),
  };
}

export function currentStudy(
  doc: Signals,
  extra: Record<string, unknown> = {},
) {
  if (
    doc.days === 365 ||
    doc.series.some((s) => s.values.length > 90 && s.metric !== "rank")
  )
    throw Error("format");
  const detail = notes.parse(extra);
  if (
    (detail.benchmark && doc.series.length > 1) ||
    (Object.keys(detail).length &&
      new Set(doc.series.map((r) => r.term)).size > 1)
  )
    throw Error("format");
  return signals.parse({
    ...doc,
    series: doc.series.map((s) => ({
      ...s,
      revision: 2,
      notes: Object.keys(detail).length ? detail : s.notes,
    })),
  });
}

export function describe(row: Series, asOf: string, n: number) {
  const w = windowOf(row, asOf, n);
  const d = row.notes;
  const reasons: string[] = [];
  const tags = ["potential"];
  if (!w) return { tags: [], reasons: ["Ngoài kỳ nghiên cứu"] };
  if (d?.distinction && d.use && d.problem) {
    tags.push("unique");
    reasons.push("Có mô tả khác biệt và vấn đề cần giải quyết");
  }
  if (
    d?.benchmark &&
    ["sold", "search", "index"].includes(row.metric) &&
    w.full &&
    w.mean !== null &&
    w.mean >= d.benchmark
  ) {
    tags.push("demand");
    reasons.push(
      "Trung bình đạt ngưỡng khai báo " +
        d.benchmark +
        " " +
        units[row.metric] +
        "/ngày",
    );
  }
  if (
    w.trend?.direction === "tăng" &&
    ["sold", "search", "index", "engagement", "content", "views"].includes(
      row.metric,
    )
  ) {
    tags.push("rising");
    reasons.push("Tăng trong kỳ · " + units[row.metric]);
  }
  if (
    d?.terms ||
    d?.contentIdea ||
    (["content", "engagement", "views"].includes(row.metric) &&
      w.mean !== null &&
      w.mean > 0)
  ) {
    tags.push("affiliate");
    reasons.push("Có cơ sở khảo sát nội dung hoặc chương trình Affiliate");
  }
  if (d?.supplier && d.price && d.cost && d.price > d.cost)
    reasons.push("Giá bán khai báo cao hơn giá nhập, còn thiếu chi phí");
  if (!w.full) reasons.push("Ít dữ liệu, cần kiểm tra thêm");
  if (!reasons.length)
    reasons.push("Có quan sát trong kỳ, cần kiểm tra nhu cầu");
  return { tags, reasons };
}

export function comparePrices(rows: Profile[]) {
  const first = rows[0];
  if (
    !first ||
    first.source !== "open-prices" ||
    !first.unit ||
    !first.store ||
    !first.pack
  )
    return null;
  const key = (p: Profile) =>
    JSON.stringify([
      p.source,
      p.product,
      p.variant,
      p.pack,
      p.unit,
      p.currency,
      p.store,
      p.region,
      p.adapter,
    ]);
  const days = new Map<string, number>();
  for (const p of rows) {
    if (key(p) !== key(first)) return null;
    if (days.has(p.observed) && days.get(p.observed) !== p.price)
      return { conflict: true } as const;
    days.set(p.observed, p.price);
  }
  const dates = [...days.keys()].sort(),
    values = [...days.values()].sort((a, b) => a - b),
    n = values.length;
  const low = values[0],
    high = values[n - 1];
  return {
    conflict: false,
    n,
    low,
    high,
    spread: high - low,
    median: (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2,
    mean: sum(values) / n,
    start: dates[0],
    end: dates[n - 1],
    delta: n > 1 ? days.get(dates[n - 1])! - days.get(dates[0])! : null,
  } as const;
}
