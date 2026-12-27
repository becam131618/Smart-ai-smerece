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
  return report.items.map(({ name, supplier, code, price, sold, rating, link }) => {
    const plan = plans[report.market + ":" + code];
    const result = plan ? estimate(plan) : null;
    const profit = result?.profit ?? null;
    const checks = report.market === "Tiki"
      ? history.filter((h) => h.action === "tiki" && h.code === code).reverse()
      : [];
    const stock = stockState(checks);
    return {
      rejected: history.some(h => h.action === "reject" &&
        (h.source?.code === code || (!!link && h.source?.link === link))),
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

export function directorReport(rows: ReturnType<typeof comparisonRows>, selected?: string) {
  const eligible = sortedRows(rows, "score").filter(
    (row) => !row.rejected && (row.opportunity.score ?? 0) > 0 && row.stock !== "Hết hàng" &&
      row.profit !== null && row.profit > 0,
  );
  // Khi đã trình, luôn theo đúng sản phẩm đã chọn, kể cả khi không đứng đầu.
  const product = selected === undefined ? eligible[0] : rows.find(r => r.code === selected);
  const warnings: string[] = [];
  const missing = rows.filter(row => row.profit === null).length;
  const soldOut = rows.filter(row => row.stock === "Hết hàng").length;
  const unprofitable = rows.filter(row => row.profit !== null && row.profit <= 0).length;
  const rejected = rows.filter(row => row.rejected).length;
  if (rejected && selected === undefined)
    warnings.push("Đã loại " + rejected + " sản phẩm bị từ chối trong nhiệm vụ này.");
  if (!product) {
    if (missing) warnings.push("Chưa có phương án hợp lệ cho " + missing + " sản phẩm.");
    if (soldOut) warnings.push(soldOut + " sản phẩm đã hết hàng.");
    if (unprofitable) warnings.push(unprofitable + " phương án dự kiến lỗ hoặc hòa vốn.");
  } else {
    if (product.stock !== "Còn hàng") warnings.push("Cần xác nhận tồn kho với nhà bán.");
    if (product.plannedPrice && Number(product.plannedPrice) !== product.price)
      warnings.push("Giá tính lợi nhuận khác giá đã lưu từ sàn.");
    if (product.rating === null || product.sold === null)
      warnings.push("Thiếu số liệu đánh giá hoặc lượt bán.");
    if (product.profit === null) warnings.push("Chưa có phương án lợi nhuận đã lưu.");
    if (product.profit !== null && product.profit <= 0)
      warnings.push("Phương án đã chọn chưa có lãi.");
  }
  return { product, warnings, eligible: eligible.length, missing };
}
