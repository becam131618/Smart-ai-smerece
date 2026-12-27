import type { Movement, financialReport } from "./financial-report";

type Report = ReturnType<typeof financialReport>;
const day = 86400000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function compareCosts(entries: Movement[], start: string, end: string) {
  const first = Date.parse(start);
  const duration = Date.parse(end) - first + day;
  const from = iso(first - duration);
  const to = iso(first - day);
  const tasks = new Map<string, { before: bigint; current: bigint }>();
  let before = 0n;
  for (const entry of entries) {
    if (entry.day < from || entry.day > end ||
        (entry.kind !== "expense" && entry.kind !== "payable")) continue;
    const row = tasks.get(entry.task) ?? { before: 0n, current: 0n };
    const value = BigInt(entry.amount);
    if (entry.day < start) {
      before += value;
      row.before += value;
    } else row.current += value;
    tasks.set(entry.task, row);
  }
  const increases = Array.from(tasks, ([task, row]) => ({
    task, ...row, change: row.current - row.before,
  })).filter(row => row.change > 0n)
    .sort((a, b) => a.change === b.change ? 0 : a.change > b.change ? -1 : 1);
  return { from, to, before, increases };
}

export function costSpike(current: bigint, before: bigint, threshold: number) {
  return before > 0n && (current - before) * 100n >= before * BigInt(threshold);
}

export function financeAdvice(data: Report, end: string, opening: bigint | null) {
  const horizon = iso(Date.parse(end) + 7 * day);
  let due = 0n, collect = 0n;
  let firstGap = "";
  const balance = opening === null ? null : opening + data.net;
  if (balance !== null && balance < 0n) firstGap = end;
  for (const { entry, remaining } of data.outstanding) {
    if (!entry.due || entry.due > horizon) continue;
    if (entry.kind === "receivable") {
      collect += remaining;
      continue;
    }
    due += remaining;
    if (!firstGap && balance !== null && due > balance)
      firstGap = entry.due < end ? end : entry.due;
  }
  const gap = balance === null ? null : due > balance ? due - balance : 0n;
  const risk = data.profit < 0n ? "loss" :
    data.revenue > 0n && data.profit * 10n <= data.revenue ? "thin" : null;
  return { risk, horizon, due, collect, gap, firstGap, balance };
}
