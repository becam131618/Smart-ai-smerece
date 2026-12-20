import { checkpoints, shift } from "./shopeeHistory";

export type Sample = { at: number; sold: number; reset?: boolean };
export type Ledger = Record<string, Record<string, Sample>>;

export function counterWeeks(days: Ledger, id: string, day: string) {
  const entries = Object.keys(days)
    .sort()
    .reverse()
    .flatMap((d) => (days[d][id] ? [days[d][id]] : []));
  for (let age = 1; age <= 7; age++) {
    const end = shift(day, -age);
    const [a, b, c] = checkpoints(end).map((d) => days[d]?.[id]);
    if (!a || !b || !c) continue;
    const week = 7 * 86400000;
    if (
      [b.at - a.at, c.at - b.at].some(
        (span) => Math.abs(span - week) > 2 * 3600000,
      )
    )
      continue;
    if (
      entries.some(
        (x, i) =>
          x.at >= a.at && (x.reset || (i > 0 && x.sold > entries[i - 1].sold)),
      )
    )
      return "reset";
    return { previous: b.sold - a.sold, current: c.sold - b.sold, end };
  }
}
