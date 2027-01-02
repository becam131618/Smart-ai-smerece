import type { PoolClient } from "pg";
import { normalize } from "./catalog.ts";
import {
  analyse,
  describe,
  signals,
  windowOf,
  type Signals,
} from "./research.ts";
import type { Profile } from "./observations.ts";

export const interests = {
  potential: "Sản phẩm tiềm năng",
  unique: "Sản phẩm độc đáo",
  demand: "Sản phẩm nhu cầu cao",
  rising: "Sản phẩm đang lên xu hướng",
  affiliate: "Phù hợp Affiliate",
};
export type Filters = {
  span?: string;
  intent?: string;
  sale?: string;
  productQuery?: string;
};
type Evidence = { id: string; mode: string; doc: unknown };
type Quote = { id: string; record: Profile };
export function shortlist(
  today: string,
  days: 7 | 30 | 90,
  reports: Evidence[],
  prices: Quote[],
) {
  const results: { key: string; mode: string; doc: Signals }[] = [];
  for (const p of prices) {
    const r = p.record;
    if (
      r.source !== "user" ||
      r.currency !== "VND" ||
      r.region !== "VN" ||
      r.observed > today
    )
      continue;
    const parsed = signals.safeParse({
      category: r.category ?? "Chưa phân nhóm",
      country: "VN",
      days,
      asOf: today,
      published: null,
      series: [
        {
          revision: 2,
          term: r.name,
          source: "Báo giá người dùng",
          metric: "quote",
          basis: r.proof,
          values: [r.price],
          start: r.observed,
          ref: p.id,
          notes: {
            supplier: r.supplier,
            price: r.price,
            ...(r.terms ? { terms: r.terms } : {}),
          },
        },
      ],
    });
    if (parsed.success && windowOf(parsed.data.series[0], today, days))
      results.push({ key: p.id, mode: "", doc: parsed.data });
  }
  for (const r of reports) {
    const parsed = signals.safeParse(r.doc);
    if (!parsed.success) continue;
    const from = parsed.data;
    const doc: Signals = {
      ...from,
      days,
      asOf: today,
      series: from.series
        .filter((s) => !s.ref && windowOf(s, today, days))
        .map((s) => ({
          ...s,
          revision: 2,
          ref: r.id,
          start: windowOf(s, today, 90)!.start,
          values: windowOf(s, today, 90)!.values,
        })),
    };
    if (!doc.series.length || analyse(doc, r.mode).conflict) continue;
    for (const term of new Set(doc.series.map((s) => s.term))) {
      const rows = doc.series.filter((s) => s.term === term);
      const subset = signals.safeParse({ ...doc, series: rows });
      if (subset.success)
        results.push({
          key: r.id + "." + from.series.findIndex((s) => s.term === term),
          mode: r.mode,
          doc: subset.data,
        });
    }
  }
  return results
    .map((c) => {
      const info = c.doc.series.map((s) => {
        const base = describe(s, today, days);
        if (
          days > 7 &&
          !base.tags.includes("rising") &&
          describe(s, today, 7).tags.includes("rising")
        ) {
          base.tags.push("rising");
          base.reasons.push("Tăng trong 7 ngày gần nhất · " + s.term);
        }
        if (
          days === 90 &&
          !base.tags.includes("demand") &&
          describe(s, today, 30).tags.includes("demand")
        ) {
          base.tags.push("demand");
          base.reasons.push(
            "Đạt ngưỡng khai báo trong 30 ngày gần nhất · " + s.term,
          );
        }
        return base;
      });
      return {
        ...c,
        tags: [...new Set(info.flatMap((i) => i.tags))],
        reasons: [...new Set(info.flatMap((i) => i.reasons))],
      };
    })
    .sort((a, b) => b.tags.length - a.tags.length);
}

export function matches(c: ReturnType<typeof shortlist>[number], f: Filters) {
  const q =
    typeof f.productQuery === "string"
      ? normalize(f.productQuery.slice(0, 100))
      : "";
  return (
    (!f.intent || c.tags.includes(f.intent)) &&
    (!f.sale || !c.mode || c.mode === f.sale) &&
    normalize(c.doc.category + " " + c.doc.series[0].term).includes(q)
  );
}
export async function scout(
  db: PoolClient,
  scope: string,
  today: string,
  days: 7 | 30 | 90,
  refs: string[] | null = null,
) {
  const reports = await db.query<Evidence>(
    `select id,payload->>'mode' mode,payload->'research' doc from studio.execution_runs
 where office_id=$1 and ($3::uuid[] is null or id=any($3)) and tool='market.report' and status='approved' and started>=($2::date-89)::timestamp at time zone 'UTC'
 and not ((payload#>'{research,series,0}') ? 'ref') order by started desc limit 40`,
    [scope, today, refs],
  );
  const prices = await db.query<Quote>(
    `select id,record from studio.market_observations o where office_id=$1 and ($3::uuid[] is null or id=any($3)) and source='user' and record->>'region'='VN'
 and record->>'currency'='VND' and (record->>'observed')::date between $2::date-89 and $2::date
 and not exists(select from studio.market_observations n where n.profile=o.profile and n.version>o.version)
 order by collected desc limit 50`,
    [scope, today, refs],
  );
  return shortlist(today, days, reports.rows, prices.rows);
}

// Narrow command routing. Preserve the existing director path for compound plans.
export function marketIntent(note: string) {
  const t = normalize(note);
  if (
    /\b(web|website|landing page|marketing|noi dung|dang bai|mua hang|chi tien)\b/.test(
      t,
    ) ||
    !/\b(tim|goi y|kham pha|de xuat)\b.*\b(san pham|mat hang|hang hoa|co hoi)\b/.test(
      t,
    )
  )
    return null;
  const params = new URLSearchParams({
    m: "director",
    intent: /doc dao|khac biet/.test(t)
      ? "unique"
      : /nhu cau cao|pho bien/.test(t)
        ? "demand"
        : /moi noi|xu huong|dang len/.test(t)
          ? "rising"
          : /affiliate/.test(t)
            ? "affiliate"
            : "potential",
    span: t.match(/\b(7|30|90) ngay\b/)?.[1] ?? "90",
  });
  if (/affiliate/.test(t)) params.set("sale", "Affiliate");
  else if (/tu ban/.test(t)) params.set("sale", "Bán hàng");
  return params.toString();
}
