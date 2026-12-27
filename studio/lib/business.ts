import type { Task } from "./db";
import { projection } from "./quotes.ts";

type SalesTask = Pick<Task, "id" | "title" | "stage" | "paused" | "dossier" | "quotes" | "other_leads">;

function emptyTotals() {
  return {
    customers: 0, converted: 0, pending: 0, approved: 0, returned: 0,
    revenue: 0n, costs: 0n, profit: 0n, units: 0n, invalid: 0,
  };
}

type Totals = ReturnType<typeof emptyTotals>;
type Product = {
  name: string; supplier: string; code?: string;
  tasks: { id: string; title: string; state: string; pending: number }[];
  totals: Totals;
};

export function conversion({ customers, converted }: Totals) {
  return customers ? (converted / customers).toLocaleString("vi-VN", {
    style: "percent", maximumFractionDigits: 2,
  }) : "—";
}

function accumulate(t: SalesTask, totals: Totals) {
  const leads = [{ customers: t.dossier.customers, quotes: t.quotes }, ...t.other_leads];
  for (const lead of leads) {
    if (lead.customers) totals.customers++;
    let converted = false;
    for (const quote of lead.quotes ?? []) {
      if (quote.status === "pending") totals.pending++;
      if (quote.status === "returned") totals.returned++;
      if (quote.status !== "approved") continue;
      totals.approved++;
      converted = true;
      const result = projection(quote.inputs);
      if (!result) {
        totals.invalid++;
        continue;
      }
      totals.revenue += result.revenue;
      totals.costs += result.costs;
      totals.profit += result.profit;
      totals.units += BigInt(quote.inputs.orders);
    }
    if (lead.customers && converted) totals.converted++;
  }
}

export function businessReport(tasks: SalesTask[]) {
  const products = new Map<string, Product>();
  const totals = emptyTotals();
  for (const task of tasks) {
    if (task.stage !== 3 && task.stage !== 4) continue;
    const source = task.dossier.source;
    // Never merge unrelated offers by display name or customer alias.
    const key = source?.link
      ? JSON.stringify([source.link, source.code || "", source.supplier])
      : task.id;
    const product: Product = products.get(key) ?? {
      name: source?.name || task.title, supplier: source?.supplier || "", code: source?.code,
      tasks: [], totals: emptyTotals(),
    };
    const before = product.totals.pending;
    accumulate(task, product.totals);
    product.tasks.push({
      id: task.id, title: task.title, pending: product.totals.pending - before,
      state: task.stage === 4 ? "Hoàn thành" : task.paused ? "Tạm dừng" : "Đang bán hàng",
    });
    products.set(key, product);
  }
  for (const { totals: row } of products.values()) {
    totals.customers += row.customers;
    totals.converted += row.converted;
    totals.pending += row.pending;
    totals.returned += row.returned;
    totals.approved += row.approved;
    totals.units += row.units;
    totals.invalid += row.invalid;
    totals.revenue += row.revenue;
    totals.costs += row.costs;
    totals.profit += row.profit;
  }
  return { totals, products: [...products.values()].sort((a, b) =>
    b.totals.pending - a.totals.pending || a.name.localeCompare(b.name, "vi")) };
}
