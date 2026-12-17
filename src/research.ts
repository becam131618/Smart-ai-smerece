import { z } from "zod";
const pct = z.number().min(0).max(100);
const count = z.number().int().nonnegative();
export const research = z.object({
  supplier: z.string().trim().min(1),
  before: count,
  now: count,
  commission: pct,
  trust: pct,
  competition: pct,
  creative: pct,
  sample: z.boolean(),
});
export const criteria = [
  "Nhu cầu",
  "Xu hướng",
  "Hoa hồng",
  "Uy tín",
  "Lợi thế cạnh tranh",
  "Nội dung",
];
export const weights = [25, 20, 20, 15, 10, 10];
export function assess(r: z.infer<typeof research>) {
  const growth = r.before ? (r.now - r.before) / r.before : null;
  const ratios = [
    r.now / 1000,
    growth === null ? 0 : 0.5 + growth,
    r.commission / 20,
    r.trust / 100,
    1 - r.competition / 100,
    r.creative / 100,
  ];
  const points = ratios.map((x, i) =>
    Math.round(weights[i] * Math.max(0, Math.min(1, x))),
  );
  return {
    points,
    total: points.reduce((a, b) => a + b, 0),
    trend:
      growth === null
        ? "Thiếu mốc"
        : (growth > 0 ? "+" : "") + Number((growth * 100).toFixed(1)) + "%",
  };
}
