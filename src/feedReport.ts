import { rateOf } from "./catalog";
import type { Candidate } from "./discovery";
import type { Market, scanFeeds } from "./marketFeeds";
import { identify } from "./scout";

export type Scans = Awaited<ReturnType<typeof scanFeeds>>;
export type Segment = "all" | "rates" | "rising";
export function selectOffers(
  rows: Candidate[],
  market: Market | undefined,
  segment: Segment,
) {
  return rows.filter((row) => {
    if (market && identify(row.p.url).market !== market) return false;
    if (segment === "all") return true;
    if ((rateOf(row.p) ?? 0) <= 0) return false;
    return segment === "rates" || !!row.sales?.qualified;
  });
}
export function feedReport(scans: Scans, rows: Candidate[]) {
  return scans.map((scan) => {
    const found = scan.items ? selectOffers(rows, scan.market, "all") : [];
    return {
      market: scan.market,
      live: scan.live,
      savedAt: scan.savedAt,
      available: scan.items?.length ?? null,
      found: found.length,
      rates: selectOffers(found, undefined, "rates").length,
      rising: selectOffers(found, undefined, "rising").length,
    };
  });
}
