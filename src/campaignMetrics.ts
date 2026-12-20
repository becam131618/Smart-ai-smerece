import { auditLink } from "./linkAudit";
import type { Order } from "./business";
import { finances } from "./finance";
import type { Data, Product } from "./model";
import { orderIndex } from "./orderIdentity";
import { performanceByProduct } from "./performance";

export function campaignMetrics(
  orders: Order[],
  products: Product[],
  ledger?: Pick<Data, "expenses" | "campaignPlans">,
  month = "",
) {
  const index = orderIndex(products);
  const groups = new Map<string, Order[]>();
  const missing: Order[] = [];
  let samples = 0;
  for (const o of orders) {
    if (o.kind !== "Affiliate") continue;
    const p = index.find(o);
    if (p?.origin === "Mẫu" || p?.research?.sample) {
      samples++;
      continue;
    }
    if (!o.campaignCode) {
      missing.push(o);
      continue;
    }
    const rows = groups.get(o.campaignCode) ?? [];
    rows.push(o);
    groups.set(o.campaignCode, rows);
  }
  const plans = new Map(ledger?.campaignPlans.map((p) => [p.code, p]));
  const spent = new Map<string, number>();
  const allSpend = new Map<string, number>();
  for (const e of ledger?.expenses ?? []) {
    const code = e.campaignCode;
    if (!code) continue;
    allSpend.set(code, (allSpend.get(code) ?? 0) + e.amount);
    if (e.date.startsWith(month)) {
      spent.set(code, (spent.get(code) ?? 0) + e.amount);
      if (!groups.has(code)) groups.set(code, []);
    }
  }
  if (!month)
    for (const code of plans.keys())
      if (!groups.has(code)) groups.set(code, []);
  const campaigns = Array.from(groups, ([code, rows]) => {
    const money = finances(rows, [], "");
    const pending = rows.filter((o) => o.status === "Chờ xác nhận").length;
    const complete = rows.filter((o) => o.status === "Hoàn tất").length;
    const excluded = rows.length - complete - pending;
    const ads = spent.get(code) ?? 0;
    const lifetime = allSpend.get(code) ?? 0;
    const plan = plans.get(code);
    const costs = money.fees + ads;
    const net = money.missing ? null : money.paid - costs;
    const reason = money.missing
      ? "Thiếu chi phí của " + money.missing + " đơn"
      : pending
        ? "Còn " + pending + " đơn chờ xác nhận"
        : money.unpaid
          ? "Còn hoa hồng chưa nhận"
          : rows.length < 3
            ? "Cần ít nhất 3 đơn"
            : "";
    return {
      code,
      rows,
      complete,
      pending,
      excluded,
      net,
      ads,
      lifetime,
      plan,
      roi:
        !ledger || reason || net === null || !costs
          ? null
          : (net / costs) * 100,
      reason,
      paid: money.paid,
      unpaid: money.unpaid,
      fees: money.fees,
      average: reason || net === null ? null : net / rows.length,
    };
  }).sort((a, b) => a.code.localeCompare(b.code, "vi"));
  return { campaigns, missing, samples };
}
export type CampaignMetrics = ReturnType<
  typeof campaignMetrics
>["campaigns"][number];

export function campaignProducts(
  group: CampaignMetrics,
  products: Product[],
  now: number,
) {
  const rows = performanceByProduct(group.rows, products, now);
  const paused = new Set(
    rows.filter((r) => r.decision === "Tạm dừng").map((r) => r.product?.code),
  );
  const choices = new Map<string, Product>();
  const results = rows.map((r) => {
    if (r.decision !== "Tiếp tục") return r;
    if (r.unpaid) return { ...r, decision: "Chờ nhận hoa hồng" };
    const p = r.product;
    if (!p || !p.affiliate?.rate || auditLink(p, now).status !== "matched")
      return {
        ...r,
        decision: "Kiểm tra liên kết",
        reason: "Cần xác nhận đúng mã hàng và tỷ lệ hoa hồng dương.",
      };
    if (
      !paused.has(p.code) &&
      p.category !== "Chưa phân nhóm" &&
      !choices.has(p.category)
    )
      choices.set(p.category, p);
    return r;
  });
  return results.map((r) => ({
    ...r,
    alternative:
      r.decision === "Tạm dừng" && r.product
        ? choices.get(r.product.category)
        : undefined,
  }));
}

export function campaignAlerts(groups: CampaignMetrics[]) {
  return groups
    .filter((g) => g.ads > 0 && g.net !== null && g.net < 0)
    .map((g) => ({
      code: g.code,
      loss: -g.net!,
      confirmed: g.roi !== null,
      reason: g.rows.length
        ? g.reason
        : "Đã chi quảng cáo, chưa có đơn gắn mã trong kỳ.",
    }))
    .sort(
      (a, b) => Number(b.confirmed) - Number(a.confirmed) || b.loss - a.loss,
    );
}
