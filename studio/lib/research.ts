import { z } from "zod";
import { keyword, type Profile } from "./observations.ts";
import { tool } from "./execution.ts";

export const units = {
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
const series = z.strictObject({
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
          s.values.some((v) => v !== null) &&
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
type Signals = z.infer<typeof signals>;
export const reportTool = {
  ...tool("market")!,
  id: "market.report",
  name: "Nghiên cứu tín hiệu Việt Nam",
  description: "Đối chiếu hai kỳ cùng thang và ghi thiếu hụt theo nhóm",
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
function assess(s: Series, x: Signals) {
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
    const id = JSON.stringify(
      [s.term, s.metric, s.source, s.basis].map((v) => v.toLowerCase()),
    );
    const old = unique.get(id);
    if (
      old &&
      (old.start !== s.start ||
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
  const candidates = rows.filter(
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
      ? "Tín hiệu tăng cần khảo sát: " + leads.join(", ")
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
