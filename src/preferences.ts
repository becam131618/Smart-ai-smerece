import { z } from "zod";
const key = "smart-scout-source";
const filterKey = "smart-scout-filter";
const defaults = { q: "", max: "", min: "", order: "score" } as const;
const numeric = z
  .string()
  .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= 0));
const filter = z.object({
  q: z.string(),
  max: numeric,
  min: numeric.refine((v) => Number(v) <= 100),
  order: z.enum(["score", "price", "income"]),
});
function readPreset() {
  try {
    return filter.parse(JSON.parse(localStorage.getItem(filterKey) || "null"));
  } catch {
    return defaults;
  }
}
export { key, filterKey, defaults, filter, readPreset };
export const autoKey = "smart-daily-source";

const partnerKey = "smart-finder-partners";
const list = z
  .array(
    z
      .url({ protocol: /^https$/ })
      .refine((v) => !new URL(v).username && !new URL(v).password),
  )
  .max(4);
export function loadPartners(): string[] {
  try {
    return list.parse(JSON.parse(localStorage.getItem(partnerKey) ?? "[]"));
  } catch {
    return [];
  }
}
export function savePartners(next: string[]) {
  localStorage.setItem(partnerKey, JSON.stringify(list.parse(next)));
}
