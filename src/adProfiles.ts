import { z } from "zod";
import type { AdReport, AdMapping } from "./adReport";

const header = z.string().trim().min(1).max(150);
const profile = z
  .object({
    name: z.string().trim().min(1).max(60),
    headers: z.array(header).min(5).max(120),
    fields: z.array(header.nullable()).length(6),
  })
  .refine(({ headers, fields }) => {
    const chosen = fields.filter((x) => x !== null);
    return (
      new Set(headers).size === headers.length &&
      new Set(chosen).size === chosen.length &&
      fields.slice(0, 5).every(Boolean) &&
      chosen.every((x) => headers.includes(x))
    );
  });
export type AdProfile = z.infer<typeof profile>;
export const adProfiles = z
  .array(profile)
  .refine((list) => new Set(list.map((p) => p.name)).size === list.length);
export function makeProfile(
  name: string,
  report: AdReport,
  mapping: AdMapping,
): AdProfile {
  const { headers } = report;
  return profile.parse({
    name,
    headers,
    fields: mapping.indices.map((i) => (i === -1 ? null : headers[i])),
  });
}
// A column's position can change. Its full title (including currency) must match.
export function matchingProfiles(profiles: AdProfile[], report: AdReport) {
  const positions = new Map(report.headers.map((h, i) => [h, i]));
  return profiles.flatMap((p) => {
    if (
      p.headers.length !== positions.size ||
      !p.headers.every((h) => positions.has(h))
    )
      return [];
    const indices = p.fields.map((h) => (h === null ? -1 : positions.get(h)!));
    if (report.currencies.length && !report.currencies.includes(indices[5]))
      return [];
    return [{ name: p.name, indices }];
  });
}
