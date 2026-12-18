import { z } from "zod";

// Counts supplied by a merchant refer to two non-overlapping weeks, not lifetime sales.
const units = z.number().int().nonnegative();
export const salesPeriod = z.object({
  end: z.iso.date(),
  previous: units,
  current: units,
});
type Period = z.infer<typeof salesPeriod>;
const DAY = 86400000;
export function vietnamDay(at: number) {
  return new Date(at + 7 * 3600000).toISOString().slice(0, 10);
}
export function salesSignal(period: Period | undefined, at: number) {
  if (!period) return;
  const { previous, current, end } = period;
  const age = (Date.parse(vietnamDay(at)) - Date.parse(end)) / DAY;
  const delta = current - previous;
  const percent = previous ? (delta / previous) * 100 : null;
  const fresh = age >= 1 && age <= 7;
  const qualified =
    fresh && previous >= 10 && delta >= 5 && current * 10 >= previous * 11;
  const reason =
    age < 1
      ? "Kỳ chưa kết thúc"
      : age > 7
        ? "Dữ liệu cũ"
        : previous < 10
          ? "Mốc trước quá nhỏ"
          : qualified
            ? "Lượt bán tăng"
            : delta < 0
              ? "Lượt bán giảm"
              : delta === 0
                ? "Lượt bán đi ngang"
                : "Mức tăng còn thấp";
  return { fresh, qualified, reason, delta, percent, end, previous, current };
}
export function salesText(s: ReturnType<typeof salesSignal>) {
  if (!s) return "Chưa có số bán hai tuần";
  const points =
    s.percent == null
      ? ""
      : " (" +
        (s.percent > 0 ? "+" : "") +
        s.percent.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) +
        "%)";
  return (
    s.previous.toLocaleString("vi-VN") +
    " → " +
    s.current.toLocaleString("vi-VN") +
    points
  );
}
