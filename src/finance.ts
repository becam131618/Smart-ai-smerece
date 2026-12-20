import { z } from "zod";
import { campaignCode, type Order } from "./business";

export const expense = z.object({
  campaignCode: campaignCode.optional(),
  id: z.string().min(1),
  date: z.iso.date(),
  label: z.string().trim().min(1).max(150),
  amount: z.number().int().positive(),
});
export type Expense = z.infer<typeof expense>;

export function finances(orders: Order[], expenses: Expense[], month: string) {
  const costs = expenses
    .filter((e) => e.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));
  const rows = orders.filter((o) => o.date.startsWith(month));
  let direct = 0,
    affiliate = 0,
    paid = 0,
    fees = 0,
    unknown = 0,
    missing = 0;
  for (const row of rows) {
    fees += row.cost ?? 0;
    if (row.cost == null) missing++;
    if (!row.kind) unknown++;
    if (row.status !== "Hoàn tất") continue;
    if (row.kind === "Bán trực tiếp") direct += row.amount;
    if (row.kind === "Affiliate") {
      affiliate += row.commission;
      if (row.paid) paid += row.commission;
    }
  }
  const overhead = costs.reduce((sum, e) => sum + e.amount, 0);
  return {
    direct,
    affiliate,
    paid,
    unpaid: affiliate - paid,
    fees,
    overhead,
    costs,
    unknown,
    missing,
    profit: unknown || missing ? null : direct + affiliate - fees - overhead,
  };
}
