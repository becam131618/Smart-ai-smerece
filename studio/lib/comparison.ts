import { opportunity } from "./opportunity.ts";
import { estimate } from "./profit.ts";
import type { Task } from "./db";
import type { Report } from "./discovery";

// Nhật ký truyền vào theo thứ tự mới nhất trước, giống phần kiểm tra Tiki.
export function stockState(checks: Task["history"]) {
  const blocked = checks.find((h) => h.stock === "sold" || h.stock === "available")?.stock === "sold";
  if (blocked) return "Hết hàng";
  if (checks[0]?.stock === "available") return "Còn hàng";
  return checks.length ? "Chưa rõ" : "Chưa kiểm tra";
}

export function comparisonRows(report: Report, history: Task["history"], plans: Task["plans"] = {}) {
  return report.items.map(({ name, supplier, code, price, sold, rating }) => {
    const plan = plans[report.market + ":" + code];
    const result = plan ? estimate(plan) : null;
    const profit = result?.profit ?? null;
    const checks = report.market === "Tiki"
      ? history.filter((h) => h.action === "tiki" && h.code === code).reverse()
      : [];
    const stock = stockState(checks);
    return {
      opportunity: opportunity({ plan, result, price, sold, rating, stock }),
      profit, orders: plan?.orders, plannedPrice: plan?.price, affiliate: plan?.affiliate,
      name, supplier, code, price: Number(price), sold, rating,
      stock,
      checkedAt: checks.find((h) => h.stock === "sold" || h.stock === "available")?.at,
    };
  });
}

export function sortedRows(rows: ReturnType<typeof comparisonRows>, order: string) {
  const priority = ["Còn hàng", "Chưa rõ", "Chưa kiểm tra", "Hết hàng"];
  return [...rows].sort((a, b) => {
    if (order === "score") return (b.opportunity.score ?? -1) - (a.opportunity.score ?? -1);
    if (order === "profit") {
      if (a.profit === b.profit) return 0;
      if (a.profit === null) return 1;
      if (b.profit === null) return -1;
      return a.profit > b.profit ? -1 : 1;
    }
    if (order === "price") return a.price - b.price;
    if (order === "sold" || order === "rating")
      return (b[order] ?? -1) - (a[order] ?? -1);
    if (order === "stock") return priority.indexOf(a.stock) - priority.indexOf(b.stock);
    return 0;
  });
}
