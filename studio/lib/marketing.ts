import type { Task } from "./db";
import { estimate } from "./profit.ts";
import { matchedOffer } from "./product-analysis.ts";

type PlanningTask = Pick<Task, "stage" | "paused" | "dossier" | "plans" | "discovery">;

export function marketingDraft(task: PlanningTask, room: string) {
  const { source, analysis, market, strategy, campaign, finance } = task.dossier;
  if (task.stage !== 2 || task.paused || !source) return null;
  const fields: Record<string, string> = {};
  const notes: string[] = [];
  if (room === "strategy") {
    if (!analysis) return null;
    const { plan } = matchedOffer(task);
    const result = plan && estimate(plan);
    fields.audience = analysis.audience || market?.segment || "Người đang so sánh " + source.name;
    fields.promise = "Giới thiệu " + source.name + " theo nhu cầu sử dụng. " +
      (analysis.strengths ? "Đối chiếu trước khi truyền thông · " + analysis.strengths
        : "Chỉ dùng đặc điểm đã kiểm chứng và nêu rõ điều kiện đổi trả.");
    if (analysis.approach) fields.approach = analysis.approach;
    if (analysis.weaknesses) notes.push(analysis.weaknesses);
    if (analysis.risk) notes.push(analysis.risk);
    fields.goal = "Trong 7 ngày thử nghiệm, ghi nhận lượt mở trang, số câu hỏi và đơn thành công theo kênh.";
    if (plan && result) {
      fields.ads = plan.ads;
      fields.goal = "Theo dõi mục tiêu " + plan.orders +
        " đơn thành công trong chiến dịch và đối chiếu chi phí quảng cáo với lãi thực tế.";
      if (source.price !== plan.price) notes.push("Giá tính lãi khác giá nguồn. Kiểm tra lại trước khi lập ngân sách.");
      if (result.profit <= 0) notes.push("Phương án chưa có lãi. Điều chỉnh chi phí trước khi chạy quảng cáo.");
      if (plan.affiliate) notes.push("Công khai quan hệ tiếp thị liên kết và đối chiếu hoa hồng sau hoàn đơn.");
    } else {
      notes.push("Chưa có phương án khớp. Tự đặt ngân sách sau khi kiểm tra chi phí.");
    }
    if (campaign?.channel) notes.push("Kênh chiến dịch đang lưu · " + campaign.channel);
    if (finance?.ads) notes.push("Quảng cáo trong dự toán · " + Number(finance.ads).toLocaleString("vi-VN") + " ₫");
  } else if (room === "campaign" && strategy) {
    fields.name = ("Thử nghiệm · " + source.name).slice(0, 160);
    if (strategy.channel) fields.channel = strategy.channel;
    if (strategy.goal) fields.goal = strategy.goal;
    if (strategy.ads) notes.push("Ngân sách quảng cáo dự kiến · " + Number(strategy.ads).toLocaleString("vi-VN") + " ₫");
  } else if (room === "finance" && strategy?.ads) {
    fields.ads = strategy.ads;
    notes.push("Chi phí sản xuất và chi phí khác cần dự toán riêng.");
  } else return null;
  if (strategy?.ads && finance?.ads && Number(strategy.ads) !== Number(finance.ads))
    notes.unshift("Ngân sách quảng cáo trong chiến lược khác dự toán tài chính.");
  if (strategy?.channel && campaign?.channel && strategy.channel !== campaign.channel)
    notes.unshift("Kênh ưu tiên khác kênh chiến dịch đã lưu.");
  return { fields, notes };
}
