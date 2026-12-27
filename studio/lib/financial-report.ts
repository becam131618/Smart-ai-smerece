import type { Entry } from "./ledger";

export type Period = "day" | "week" | "month";
export type Movement = Pick<Entry, "id" | "kind" | "day" | "amount" | "parent" | "due"> & { task: string };
const iso = (date: Date) => date.toISOString().slice(0, 10);

export function periodBounds(date: string, period: Period, today: string) {
  const start = new Date(date + "T00:00:00Z");
  if (period === "week") start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
  if (period === "month") start.setUTCDate(1);
  const end = new Date(start);
  if (period === "week") end.setUTCDate(start.getUTCDate() + 6);
  if (period === "month") end.setUTCMonth(start.getUTCMonth() + 1, 0);
  return { start: iso(start), end: iso(end) > today ? today : iso(end) };
}

export function financialReport(entries: Movement[], start: string, end: string) {
  const debts = new Map<string, { entry: Movement; remaining: bigint }>();
  const days = new Map<string, { received: bigint; spent: bigint }>();
  let revenue = 0n, costs = 0n, received = 0n, spent = 0n;
  // A payment in this period can refer to a debt created before the period.
  for (const entry of entries) {
    if (entry.day <= end && (entry.kind === "payable" || entry.kind === "receivable"))
      debts.set(entry.id, { entry, remaining: BigInt(entry.amount) });
  }
  let count = 0;
  for (const entry of entries) {
    if (entry.day > end) continue;
    const amount = BigInt(entry.amount);
    const debt = entry.parent ? debts.get(entry.parent) : undefined;
    if (entry.kind === "payment" && debt) debt.remaining -= amount;
    if (entry.day < start) continue;
    count++;
    if (entry.kind === "income" || entry.kind === "receivable") revenue += amount;
    if (entry.kind === "expense" || entry.kind === "payable") costs += amount;
    if (entry.kind === "receivable" || entry.kind === "payable") continue;
    const row = days.get(entry.day) ?? { received: 0n, spent: 0n };
    if (entry.kind === "income" || debt?.entry.kind === "receivable") {
      received += amount;
      row.received += amount;
    } else if (entry.kind === "expense" || debt?.entry.kind === "payable") {
      spent += amount;
      row.spent += amount;
    }
    days.set(entry.day, row);
  }
  let net = 0n, required = 0n;
  let lowestDay = "";
  const daily = [...days.keys()].sort().map(day => {
    const row = days.get(day)!;
    net += row.received - row.spent;
    if (net < -required) {
      required = -net;
      lowestDay = day;
    }
    return { day, ...row, net };
  });
  let receivable = 0n, payable = 0n, overdueIn = 0n, overdueOut = 0n;
  const outstanding = [...debts.values()].filter(d => d.remaining > 0n)
    .sort((a, b) => a.entry.due!.localeCompare(b.entry.due!));
  for (const { entry, remaining } of outstanding) {
    const late = entry.due! < end;
    if (entry.kind === "receivable") {
      receivable += remaining;
      if (late) overdueIn += remaining;
    } else {
      payable += remaining;
      if (late) overdueOut += remaining;
    }
  }
  return { count, revenue, costs, profit: revenue - costs, received, spent, net, required,
    lowestDay, daily, receivable, payable, overdueIn, overdueOut, outstanding };
}
