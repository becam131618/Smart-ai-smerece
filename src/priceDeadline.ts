import { z } from "zod";

// Ngày cuối còn hiệu lực theo giờ Việt Nam, mốc chặn là đầu ngày kế tiếp.
export function priceDeadline(value: unknown) {
  if (typeof value !== "string") return;
  if (z.iso.date().safeParse(value).success)
    return Date.parse(value + "T00:00:00+07:00") + 86400000;
  if (z.iso.datetime({ offset: true }).safeParse(value).success) {
    const at = Date.parse(value);
    if (Number.isFinite(at)) return at;
  }
}
