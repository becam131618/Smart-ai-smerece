import { identity } from "./marketing-board.ts";
import { channelReports } from "./performance.ts";
import type { Task } from "./db";

type Report = ReturnType<typeof channelReports>[number];
const dong = (amount: bigint) => amount.toLocaleString("vi-VN") + " đ";

export function diagnose(report: Report) {
  const { totals: { ads, adRevenue, other, revenue, orders }, profit, count, reported } = report;
  const notes: string[] = [];
  if (reported < count) notes.push("Thiếu số liệu của " + (count - reported) + " bài. Kết quả chỉ tính các bài đã nhập.");
  if (!reported) return { notes, risk: false };
  if (profit < 0n) notes.push("Lỗ " + dong(-profit) + ". Kiểm tra giá vốn, phí và chi quảng cáo.");
  if (ads > 0n && ads >= adRevenue)
    notes.push("Chi quảng cáo cao. Doanh thu từ quảng cáo chưa vượt tiền quảng cáo, kể cả trước khi trừ giá vốn.");
  if (ads && !orders) notes.push("Đã chi quảng cáo nhưng chưa có đơn thành công. Kiểm tra theo dõi chuyển đổi.");
  if (other > revenue) notes.push("Giá vốn và chi phí khác đã vượt doanh thu. Chỉ cắt quảng cáo vẫn chưa đủ hòa vốn.");
  return { notes, risk: profit < 0n || (ads > 0n && (ads >= adRevenue || !orders)) };
}

export function budgetAdvice(task: Pick<Task, "library" | "dossier">) {
  const { campaign, strategy } = task.dossier;
  if (!campaign) return null;
  const key = identity(campaign);
  const [report] = channelReports(task.library.filter(item => identity(item.campaign) === key));
  if (!report) return null;
  const { notes, risk } = diagnose(report);
  const spent = report.totals.ads;
  const budget = strategy?.ads;
  let proposed: string | null = null;
  if (strategy?.channel !== campaign.channel)
    notes.push("Kiểm tra kênh ưu tiên trong Chiến lược trước khi điều chỉnh.");
  else if (!budget || !/^\d{1,12}$/.test(budget))
    notes.push("Chưa có ngân sách để đối chiếu.");
  else {
    const remaining = BigInt(budget) - spent;
    if (remaining < 0n) notes.push("Đã vượt ngân sách " + dong(-remaining) + ". Rà soát trước khi chi tiếp.");
    else if (report.reported < report.count) notes.push("Bổ sung đủ số liệu trước khi điều chỉnh.");
    else if (!remaining) notes.push("Đã dùng hết ngân sách. Kiểm tra trước khi cấp thêm.");
    else if (risk) {
      notes.push("Đề xuất tạm dừng phần chưa chi " + dong(remaining) + " để kiểm tra hiệu quả.");
      proposed = spent.toString();
    } else notes.push("Giữ ngân sách hiện tại. Theo dõi thêm trước khi tăng chi.");
  }
  return { notes, proposed, budget, channel: campaign.channel, name: campaign.name,
    spent: dong(spent), coverage: report.reported + "/" + report.count };
}
