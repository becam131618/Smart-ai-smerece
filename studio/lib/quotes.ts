import { estimate, type Scenario } from "./profit.ts";
import type { Task } from "./db";

export type Quote = {
  alias: string; product: string; inputs: Scenario; at: string;
  status: "pending" | "approved" | "returned"; reason?: string;
};

export function projection(input: Scenario) {
  const result = estimate(input);
  if (!result) return null;
  const units = BigInt(input.orders);
  const gross = BigInt(input.price) * units;
  const revenue = input.affiliate ? result.amount * units : gross;
  return { gross, revenue, profit: result.profit, costs: revenue - result.profit };
}

export function quoteRows(t: Pick<Task, "dossier" | "quotes" | "other_leads">) {
  return [{ customers: t.dossier.customers, quotes: t.quotes }, ...t.other_leads]
    .flatMap(({ customers, quotes }, i) => (quotes ?? []).map(quote => ({
      quote, lead: i - 1, canApprove: customers?.alias === quote.alias && customers.status !== "Ngừng liên hệ",
    }))).sort((a, b) => b.quote.at.localeCompare(a.quote.at));
}
