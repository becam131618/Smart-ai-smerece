import { auditLink } from "./linkAudit";
import type { Order } from "./business";
import { finances } from "./finance";
import type { Product } from "./model";
import { orderIndex } from "./orderIdentity";
import { performanceByProduct } from "./performance";

export function campaignMetrics(orders: Order[], products: Product[]) {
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
  const campaigns = Array.from(groups, ([code, rows]) => {
    const money = finances(rows, [], "");
    const pending = rows.filter((o) => o.status === "Chờ xác nhận").length;
    const complete = rows.filter((o) => o.status === "Hoàn tất").length;
    const excluded = rows.length - complete - pending;
    const net = money.missing ? null : money.paid - money.fees;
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
