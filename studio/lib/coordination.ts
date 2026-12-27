import { roomKeys } from "./rooms.ts";
import { marketingReview } from "./marketing-review.ts";
import { salesBoard } from "./sales-board.ts";
import { projection, quoteRows } from "./quotes.ts";
import { forecast } from "./finance.ts";
import { comparisonRows, directorReport } from "./comparison.ts";
import type { Task } from "./db";

export type Assignment = { room: string; note: string; due: string; urgent: boolean; submitted: boolean };

export function assignments(t: Pick<Task, "stage" | "history">) {
  const current = new Map<string, Assignment>();
  const keys = roomKeys(t.stage);
  for (const h of t.history) {
    if (h.action === "approve" || h.action === "reject") current.clear();
    if (h.action === "assign" && h.room && h.due && keys.includes(h.room))
      current.set(h.room, { room: h.room, note: h.note, due: h.due, urgent: !!h.urgent, submitted: false });
    if (h.action === "save") {
      const item = current.get(h.note);
      if (item) item.submitted = true;
    }
  }
  return [...current.values()];
}

export const briefs: Record<string, string> = {
  market: "Xác định nhóm khách, tín hiệu nhu cầu và nguồn kiểm chứng.",
  source: "Đối chiếu nhà bán, giá, tồn kho và liên kết sản phẩm.",
  analysis: "Đánh giá mức phù hợp, lợi nhuận và rủi ro trước khi duyệt.",
  strategy: "Chọn khách mục tiêu, kênh và ngân sách phù hợp.",
  campaign: "Xác định thời gian, mục tiêu và chỉ số đánh giá chiến dịch.",
  content: "Soạn nội dung theo lợi ích đã xác minh và kêu gọi hành động.",
  calendar: "Rà soát lịch đăng và kết quả của các bài đã duyệt.",
  website: "Kiểm tra thông tin và liên kết mua hàng của trang sản phẩm.",
  finance: "Đối chiếu dự toán, điểm hòa vốn và vốn cần bổ sung.",
  customers: "Rà soát nhu cầu và các lịch hẹn đến hạn của khách đã đồng ý.",
  sales: "Kiểm tra kịch bản tư vấn và các đề xuất đơn chờ duyệt.",
};

export function recommendations(t: Task, today: string) {
  if (t.paused || t.stage === 4) return [];
  const items: { room: string; text: string }[] = [];
  const add = (room: string, text: string) => items.push({ room, text });
  if (t.stage <= 1 && t.discovery?.items.length) {
    const report = directorReport(comparisonRows(t.discovery, t.history, t.plans),
      t.stage === 1 ? t.dossier.source?.code ?? "" : undefined);
    if (report.warnings.length) add(t.stage ? "analysis" : "source", report.warnings.join(" "));
  }
  if (t.stage === 2) {
    const review = marketingReview(t);
    if (review) add("campaign", review.decision + " · " + review.notes.join(" "));
    const plan = t.dossier.finance && forecast(t.dossier.finance);
    if (plan?.shortfall || (plan && plan.profit < 0n))
      add("finance", "Dự báo có lỗ hoặc thiếu vốn. Kiểm tra lại lịch thu chi và giá vốn.");
  }
  if (t.stage === 3) {
    const pending = quoteRows(t).filter(row => row.quote.status === "pending");
    const loss = pending.filter(row => (projection(row.quote.inputs)?.profit ?? 0n) < 0n);
    if (pending.length) add("director", pending.length + " đơn dự kiến chờ duyệt, trong đó " + loss.length + " đơn có thể lỗ.");
    const due = salesBoard([t], today).filter(row => row.priority <= 1);
    if (due.length) add("customers", due.length + " hồ sơ đã đến hoặc quá ngày hẹn. Kiểm tra trước khi liên hệ.");
  }
  for (const room of roomKeys(t.stage)) {
    if (!t.dossier[room]) add(room, briefs[room]);
  }
  return items;
}

export function workQueue(tasks: Task[], today: string) {
  return tasks.flatMap(t => t.paused ? [] : assignments(t)
    .filter(a => !a.submitted)
    .map(a => ({ ...a, title: t.title, id: t.id, late: a.due < today })))
    .sort((a,b) => Number(b.late) - Number(a.late) || Number(b.urgent) - Number(a.urgent)
      || a.due.localeCompare(b.due));
}
