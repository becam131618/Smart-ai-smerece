import type { Watch } from "./watch";
import {
  checkStockEvidence,
  scanCurrent,
  stockLookup,
} from "./sourceFreshness";
import type { Data } from "./model";
import type { Opportunity } from "./morning";
import { auditLink } from "./linkAudit";
import { performanceByProduct } from "./performance";
import { settlement } from "./settlement";
import { today } from "./business";
import { state } from "./schedule";

export function daySummary(
  data: Data,
  ranked: Opportunity[],
  now: number,
  watch?: Watch,
) {
  const day = today(now);
  const schedule = data.posts
    .filter(
      (p) => p.completed === undefined && (p.at <= now || today(p.at) === day),
    )
    .map((post) => ({ post, status: state(data, post, now) }))
    .sort(
      (a, b) =>
        Number(b.status === "Đến hạn") - Number(a.status === "Đến hạn") ||
        a.post.at - b.post.at,
    );
  const links = data.products
    .filter((p) => p.affiliate)
    .map((p) => auditLink(p, now).status);
  const blocked = links.filter((s) => s === "blocked").length;
  const manual = links.filter((s) => s === "manual").length;
  const funds = settlement(data.orders)
    .filter(
      (g) => g.orders.length && (g.key === "unpaid" || g.key === "pending"),
    )
    .reverse();
  const paused = new Set(
    performanceByProduct(data.orders, data.products, now)
      .filter((g) => g.decision === "Tạm dừng")
      .map((g) => g.product?.code),
  );
  const find = stockLookup(watch, now);
  const evidence = checkStockEvidence(watch, now, find);
  const mismatches =
    watch && scanCurrent(watch, now)
      ? data.products.flatMap((p) => {
          if (!p.affiliate || p.origin === "Mẫu" || p.research?.sample)
            return [];
          const rate = find(p)?.p.feedCommission;
          return rate == null || p.affiliate.rate === rate
            ? []
            : [{ code: p.code, entered: p.affiliate.rate, rate }];
        })
      : [];
  const eligible = ranked.filter(
    (r) =>
      r.stock &&
      r.rank >= 2 &&
      r.p.origin !== "Mẫu" &&
      !r.p.research?.sample &&
      !paused.has(r.p.code) &&
      (r.p.affiliate?.rate ?? 0) > 0 &&
      auditLink(r.p, now).status === "matched",
  );
  const candidate = eligible.find((r) => !evidence(r.p));
  const reason = !candidate && eligible.length ? evidence(eligible[0].p) : "";
  const source = candidate && find(candidate.p)?.p;
  return {
    mismatches,
    source,
    schedule,
    blocked,
    manual,
    funds,
    candidate,
    reason,
  };
}
