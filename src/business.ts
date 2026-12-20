import { z } from "zod";
import type { Data } from "./model";
import { localTime } from "./time";

const required = z.string().trim().min(1);
export const phases = [
  "Mới",
  "Đang tư vấn",
  "Đã mua",
  "Ngừng chăm sóc",
] as const;
const budget = z.object({
  limit: z.number().int().positive(),
  strict: z.boolean(),
});
export type Budget = z.infer<typeof budget>;
export function budgetLabel(value: Budget) {
  return (
    (value.strict ? "Dưới " : "Tối đa ") +
    value.limit.toLocaleString("vi-VN") +
    " ₫"
  );
}
export function formBudget(form: FormData) {
  const raw = form.get("budget");
  return raw
    ? { limit: Number(raw), strict: form.get("constraint") === "under" }
    : undefined;
}
export const customer = z.object({
  budget: budget.optional(),
  id: required,
  name: required,
  contact: z.string(),
  need: z.string(),
  interest: z.string(),
  phase: z.enum(phases),
  follow: z.union([z.literal(""), z.iso.date()]),
  notes: z.array(
    z.object({
      time: required,
      body: required,
      article: z
        .object({
          id: required,
          code: required,
          updated: z.number().int().nonnegative(),
          format: required,
        })
        .optional(),
    }),
  ),
});
export type Customer = z.infer<typeof customer>;
export const states = [
  "Chờ xác nhận",
  "Hoàn tất",
  "Đã hủy",
  "Hoàn trả",
] as const;
export const campaignCode = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/);
export const order = z
  .object({
    kind: z.enum(["Affiliate", "Bán trực tiếp"]).optional(),
    campaignCode: campaignCode.optional(),
    source: z.literal("Shopee CSV").optional(),
    cost: z.number().int().nonnegative().optional(),
    paid: z.boolean().optional(),
    sourceItem: z.string().trim().min(1).max(300).optional(),
    productId: z
      .string()
      .regex(/^(?:(?:SH|LZ|TK|TT)-[0-9]+(?:-[0-9]+)?|LOCAL:[A-Z0-9_-]+)$/)
      .optional(),
    variantId: z
      .string()
      .regex(/^\d{1,19}$/)
      .optional(),
    ref: required.toUpperCase(),
    date: z.iso.date(),
    customerId: z.string(),
    item: required,
    amount: z.number().int().positive(),
    commission: z.number().int().nonnegative(),
    status: z.enum(states),
  })
  .refine(
    (o) =>
      (!o.campaignCode || o.kind === "Affiliate") &&
      o.commission <= o.amount &&
      (o.kind !== "Bán trực tiếp" || o.commission === 0) &&
      (!o.paid ||
        (o.kind === "Affiliate" &&
          o.status === "Hoàn tất" &&
          o.commission > 0)),
  );
export type Order = z.infer<typeof order>;
export const today = (time = Date.now()) => localTime(time).slice(0, 10);
export const due = (c: Customer, date: string) =>
  !!c.follow && c.follow <= date && c.phase !== "Ngừng chăm sóc";
export function removeCustomer(data: Data, id: string) {
  return {
    customers: data.customers.filter((c) => c.id !== id),
    orders: data.orders.map((o) =>
      o.customerId === id ? { ...o, customerId: "" } : o,
    ),
  };
}
export function report(
  orders: Order[],
  month: string,
  label: (o: Order) => string = (o) =>
    [o.item, o.productId, o.variantId, o.source && !o.productId && o.ref]
      .filter(Boolean)
      .join(" · "),
) {
  const rows = orders
    .filter((o) => o.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));
  const completed = rows.filter((o) => o.status === "Hoàn tất");
  const items = new Map<string, number>();
  for (const o of completed) {
    const key = label(o);
    items.set(key, (items.get(key) ?? 0) + o.amount);
  }
  return {
    rows,
    count: completed.length,
    amount: completed.reduce((sum, o) => sum + o.amount, 0),
    commission: completed
      .filter((o) => o.kind === "Affiliate")
      .reduce((sum, o) => sum + o.commission, 0),
    items: [...items].sort((a, b) => b[1] - a[1]),
  };
}
