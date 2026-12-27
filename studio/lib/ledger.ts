export const ledgerLabels = {
  income: "Bán hàng đã thu", expense: "Chi phí đã trả",
  receivable: "Phải thu", payable: "Phải trả", payment: "Thanh toán công nợ",
};
export type Entry = {
  id: string; kind: keyof typeof ledgerLabels; amount: string; day: string;
  due: string | null; parent: string | null; note: string; void_reason: string | null;
};

export function actuals(entries: Entry[], today: string) {
  const paid = new Map<string, bigint>();
  let received = 0n, spent = 0n, receivable = 0n, payable = 0n;
  const active = entries.filter(e => !e.void_reason);
  for (const e of active) {
    if (e.kind === "payment" && e.parent)
      paid.set(e.parent, (paid.get(e.parent) ?? 0n) + BigInt(e.amount));
  }
  const rows = entries.map(e => {
    const value = BigInt(e.amount);
    const settled = paid.get(e.id) ?? 0n;
    const debt = e.kind === "receivable" || e.kind === "payable";
    const remaining = debt && !e.void_reason ? value - settled : 0n;
    if (!e.void_reason) {
      if (e.kind === "income") received += value;
      if (e.kind === "expense") spent += value;
      if (e.kind === "receivable") {
        received += settled;
        receivable += remaining;
      }
      if (e.kind === "payable") {
        spent += settled;
        payable += remaining;
      }
    }
    return { ...e, settled, remaining, overdue: remaining > 0n && !!e.due && e.due < today };
  });
  const revenue = received + receivable;
  const costs = spent + payable;
  return { rows, count: active.length, received, spent, receivable, payable, net: received - spent,
    revenue, costs, profit: revenue - costs };
}
