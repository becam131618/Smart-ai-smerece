import type { ContentVersion } from "./daily-content";

export const metricLabels = {
  views: "Lượt xem", clicks: "Lượt nhấp", orders: "Đơn thành công",
  ads: "Chi quảng cáo", other: "Giá vốn và chi phí khác",
  revenue: "Tổng doanh thu", adRevenue: "Doanh thu từ quảng cáo",
};
export type Metrics = Record<keyof typeof metricLabels, string>;
export const metricKeys = Object.keys(metricLabels) as (keyof Metrics)[];

export function parseMetrics(input: unknown): Metrics | null {
  if (!input || typeof input !== "object") return null;
  const values = input as Metrics;
  for (const key of metricKeys) {
    if (typeof values[key] !== "string" || !/^\d{1,12}$/.test(values[key])) return null;
  }
  if (Number(values.adRevenue) > Number(values.revenue)) return null;
  return Object.fromEntries(metricKeys.map(key => [key, values[key]])) as Metrics;
}

function ratio(amount: bigint, cost: bigint, percent = false) {
  if (!cost) return "—";
  const sign = amount < 0n ? -1n : 1n;
  const hundredths = (amount * sign * (percent ? 10000n : 100n) + cost / 2n) / cost;
  return (sign < 0n && hundredths ? "−" : "") +
    (hundredths / 100n).toLocaleString("vi-VN") + "," +
    String(hundredths % 100n).padStart(2, "0") + (percent ? "%" : "×");
}

export function channelReports(items: ContentVersion[]) {
  const groups = new Map<string, { count: number; reported: number; totals: Record<keyof Metrics, bigint> }>();
  for (const item of items) {
    if (item.status !== "approved" || item.publication?.status !== "done") continue;
    const key = item.campaign.channel;
    const group = groups.get(key) ?? { count: 0, reported: 0,
      totals: { views: 0n, clicks: 0n, orders: 0n, ads: 0n, other: 0n, revenue: 0n, adRevenue: 0n } };
    group.count++;
    const values = parseMetrics(item.metrics);
    if (values) {
      group.reported++;
      for (const field of metricKeys) group.totals[field] += BigInt(values[field]);
    }
    groups.set(key, group);
  }
  return Array.from(groups, ([channel, group]) => {
    const { ads, other, revenue, adRevenue } = group.totals;
    const profit = revenue - ads - other;
    return { channel, ...group, profit, roi: ratio(profit, ads + other, true), roas: ratio(adRevenue, ads) };
  });
}
