import { diagnose } from "./budget-advice.ts";
import { identity } from "./marketing-board.ts";
import { channelReports } from "./performance.ts";
import type { Task } from "./db";

export function marketingReview({ dossier, library }: Pick<Task, "dossier" | "library">) {
  const { campaign, strategy } = dossier;
  if (!campaign) return null;
  const key = identity(campaign);
  const current = library.filter(item => identity(item.campaign) === key);
  const [report] = channelReports(current);
  const latest = Array.from(new Map(current.map(item => [item.date, item])).values());
  const pending = latest.filter(item => item.status === "pending").length;
  const revise = latest.filter(item => item.status === "revise").length;
  const scheduled = current.filter(item => item.publication?.status === "scheduled").length;
  const oldSchedules = library.filter(item =>
    item.publication?.status === "scheduled" && identity(item.campaign) !== key).length;
  const { notes, risk } = report ? diagnose(report) : { notes: [], risk: false };
  const budget = strategy?.channel === campaign.channel && /^\d{1,12}$/.test(strategy.ads)
    ? BigInt(strategy.ads) : null;
  const complete = report && report.reported === report.count;
  if (!report) notes.push("Chưa có bài được xác nhận đã đăng. Kiểm tra lịch và nhập kết quả thực tế.");
  if (pending || revise) notes.push("Còn " + pending + " bản chờ duyệt và " + revise + " bản cần sửa.");
  if (scheduled) notes.push("Kiểm tra " + scheduled + " lịch chưa xác nhận đăng.");
  if (oldSchedules) notes.push("Kế hoạch cũ còn " + oldSchedules + " lịch chưa xử lý. Kiểm tra riêng trước khi chuyển bước.");
  if (budget === null) notes.push("Kiểm tra ngân sách và kênh ưu tiên trong Chiến lược.");
  else if (report && report.totals.ads > budget)
    notes.push("Chi quảng cáo vượt ngân sách " + (report.totals.ads - budget).toLocaleString("vi-VN") + " đ.");
  if (complete && report.profit === 0n) notes.push("Chiến dịch mới hòa vốn. Rà soát biên lợi nhuận.");
  if (complete && !report.totals.orders && !report.totals.ads)
    notes.push("Chưa có đơn thành công. Kiểm tra kết quả chuyển đổi.");
  let decision = "Điều chỉnh";
  if (complete && report.profit < 0n) decision = "Tạm dừng chi quảng cáo";
  else if (complete && !risk && !notes.length && report.profit > 0n && report.totals.orders > 0n) {
    decision = "Tiếp tục";
    notes.push("Đã có đơn và lợi nhuận dương trong ngân sách. Đối chiếu mục tiêu trước khi chuyển sang bán hàng.");
  }
  return { campaign, budget, report, decision, notes, scheduled };
}
