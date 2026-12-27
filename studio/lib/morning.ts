import type { Task } from "./db";
import { assignments } from "./coordination.ts";
import { salesBoard } from "./sales-board.ts";
import { quoteRows, projection } from "./quotes.ts";
import { forecast } from "./finance.ts";

export const priorities = ["Quá hạn", "Rủi ro tài chính", "Trong ngày", "Chờ duyệt"];

export function morningReport(tasks: Task[], today: string) {
  const rows: { id: string; title: string; priority: number; reasons: string[]; href: string }[] = [];
  for (const t of tasks) {
    if (t.paused || t.stage >= 4) continue;
    const signals: { priority: number; text: string; href: string }[] = [];
    const add = (priority: number, text: string, anchor = "#coordination") =>
      signals.push({ priority, text, href: "?m=director&id=" + t.id + anchor });
    const jobs = assignments(t).filter(j => !j.submitted);
    const late = jobs.filter(j => j.due < today).length;
    const due = jobs.filter(j => j.due === today).length;
    const urgent = jobs.filter(j => j.urgent && j.due > today).length;
    if (late) add(0, late + " phiếu quá hạn");
    if (due) add(2, due + " phiếu đến hạn hôm nay");
    if (urgent) add(2, urgent + " phiếu ưu tiên cao sắp tới");
    if (t.stage === 2 && t.dossier.finance) {
      const plan = forecast(t.dossier.finance);
      if (plan?.shortfall) add(1, "Dự báo thiếu vốn");
      if (plan && plan.profit < 0n) add(1, "Dự báo kinh doanh lỗ");
    }
    if (t.stage === 3) {
      const leads = salesBoard([t], today);
      for (const priority of [0, 1]) {
        const count = leads.filter(l => l.priority === priority).length;
        if (count) signals.push({
          priority: priority ? 2 : 0,
          text: count + (priority ? " lịch hẹn hôm nay" : " lịch hẹn đã trễ"),
          href: "?m=customers&id=" + t.id + "#lead-sheet",
        });
      }
      const pending = quoteRows(t).filter(r => r.quote.status === "pending");
      const losses = pending.filter(r => (projection(r.quote.inputs)?.profit ?? 0n) < 0n).length;
      if (pending.length) add(losses ? 1 : 3, pending.length + " đơn dự kiến chờ duyệt" +
        (losses ? ", " + losses + " có thể lỗ" : ""), "#quotes");
    }
    if (!signals.length) continue;
    signals.sort((a,b) => a.priority - b.priority);
    rows.push({ id: t.id, title: t.title, reasons: signals.map(s => s.text),
      priority: signals[0].priority, href: signals[0].href });
  }
  return rows.sort((a,b) => a.priority - b.priority || a.title.localeCompare(b.title,"vi"));
}
