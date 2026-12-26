import type { Task } from "./db";
import type { Report } from "./discovery";

// Nhật ký truyền vào theo thứ tự mới nhất trước, giống phần kiểm tra Tiki.
export function stockState(checks: Task["history"]) {
  const blocked = checks.find((h) => h.stock === "sold" || h.stock === "available")?.stock === "sold";
  if (blocked) return "Hết hàng";
  if (checks[0]?.stock === "available") return "Còn hàng";
  return checks.length ? "Chưa rõ" : "Chưa kiểm tra";
}

export function comparisonRows(report: Report, history: Task["history"]) {
  return report.items.map(({ name, supplier, code, price, sold, rating }) => {
    const checks = report.market === "Tiki"
      ? history.filter((h) => h.action === "tiki" && h.code === code).reverse()
      : [];
    return {
      name, supplier, code, price: Number(price), sold, rating,
      stock: stockState(checks),
      checkedAt: checks.find((h) => h.stock === "sold" || h.stock === "available")?.at,
    };
  });
}

export function sortedRows(rows: ReturnType<typeof comparisonRows>, order: string) {
  const priority = ["Còn hàng", "Chưa rõ", "Chưa kiểm tra", "Hết hàng"];
  return [...rows].sort((a, b) => {
    if (order === "price") return a.price - b.price;
    if (order === "sold" || order === "rating")
      return (b[order] ?? -1) - (a[order] ?? -1);
    if (order === "stock") return priority.indexOf(a.stock) - priority.indexOf(b.stock);
    return 0;
  });
}
