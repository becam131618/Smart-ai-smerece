import type { Task } from "./db";
import { boardData } from "./marketing-board.ts";
import { quoteRows } from "./quotes.ts";
import {
  financialReport,
  periodBounds,
  type Movement,
} from "./financial-report.ts";

export function queues(tasks: Task[]) {
  const running = tasks.filter((t) => !t.paused && t.stage < 4);
  const pending = running.flatMap((t) => {
    const director = "?m=director&id=" + t.id;
    if (t.stage === 1)
      return [
        {
          title: t.title,
          reason: "Duyệt sản phẩm",
          href: director + "#task-review",
        },
      ];
    if (t.stage === 2) {
      const drafts = boardData([t]).flatMap((c) => c.pending);
      if (drafts.length)
        return [
          {
            title: t.title,
            reason: drafts.length + " bản nội dung",
            href: "?m=campaign&id=" + t.id + "#production",
          },
        ];
    }
    if (
      t.stage === 3 &&
      quoteRows(t).some((row) => row.quote.status === "pending")
    )
      return [
        {
          title: t.title,
          reason: "Duyệt đơn dự kiến",
          href: director + "#quotes",
        },
      ];
    return [];
  });
  return { running, pending };
}

export function recorded(entries: Movement[], today: string) {
  const { start } = periodBounds(today, "month", today);
  const report = financialReport(entries, start, today);
  const has = (...kinds: string[]) =>
    entries.some(
      (e) => e.day >= start && e.day <= today && kinds.includes(e.kind),
    );
  const revenue = has("income", "receivable");
  return {
    revenue: revenue ? report.revenue : null,
    profit: revenue && has("expense", "payable") ? report.profit : null,
  };
}
