import type { Facts, Insight } from "./product-analysis";

export const sections = {
  audience: "Khách hàng mục tiêu",
  strengths: "Điểm mạnh",
  weaknesses: "Hạn chế",
  approach: "Chiến lược bán hàng",
};

export function productBrief(facts: Facts, segment?: string, ai?: Insight | null) {
  const plan = facts.scenario;
  const positives: string[] = [];
  const limits: string[] = [];
  if (facts.sold && facts.sold > 0)
    positives.push("Đã ghi nhận " + facts.sold.toLocaleString("vi-VN") + " lượt bán tích lũy.");
  else limits.push(facts.sold === 0 ? "Chưa ghi nhận giao dịch." : "Chưa rõ lượt bán.");
  if (facts.rating !== null && facts.rating >= 4)
    positives.push("Đánh giá " + facts.rating.toLocaleString("vi-VN") + "/5 sao.");
  else if (facts.rating !== null) limits.push("Điểm đánh giá dưới 4/5. Đọc các phản hồi tiêu cực.");
  if (facts.rating === null) limits.push("Chưa có điểm đánh giá.");
  else limits.push("Chưa biết số người đánh giá và thời điểm phản hồi.");
  if (facts.stock !== "Còn hàng") limits.push("Cần xác nhận hàng có sẵn.");
  if (plan && BigInt(plan.reducedProfitVND) > 0)
    positives.push("Mô phỏng vẫn có lãi khi số đơn giảm 20%.");
  if (plan && plan.priceVND !== facts.priceVND) limits.push("Giá dự tính khác giá nguồn.");
  let approach: string;
  if (!plan) {
    limits.push("Chưa tính được lợi nhuận.");
    approach = "Khảo sát mức giá người mua chấp nhận. Lập bảng chi phí trước khi chi quảng cáo.";
  } else if (BigInt(plan.profitVND) <= 0) {
    limits.push("Phương án hiện tại chưa có lãi.");
    approach = "Tạm hoãn quảng cáo. Rà soát phí và giá bán, tính lại điểm hòa vốn trước khi thử.";
  } else if (BigInt(plan.reducedProfitVND) <= 0) {
    limits.push("Giảm 20% số đơn có thể khiến lợi nhuận không còn dương.");
    approach = "Thử nội dung tự nhiên trước. Theo dõi đơn thành công và chi phí mỗi đơn để kiểm tra mức hòa vốn.";
  } else if (plan.mode === "Tiếp thị liên kết") {
    approach = "Thử bài so sánh có công khai quan hệ tiếp thị liên kết. Đo lượt nhấp và hoa hồng thực nhận sau hoàn đơn.";
  } else {
    approach = "Thử bán quy mô nhỏ sau khi xác nhận hàng. So sánh hai cách giới thiệu, đo tỷ lệ chốt và lãi sau đổi trả.";
  }
  const group = segment?.trim();
  const base = {
    audience: (group ? "Theo phiếu thị trường · " + group : "Giả thuyết · Người đang so sánh " + facts.product) +
      ". Hỏi về nhu cầu sử dụng, ngân sách và lý do chưa mua.",
    strengths: positives.join(" ") || "Chưa đủ bằng chứng để kết luận ưu điểm.",
    weaknesses: limits.join(" "),
    approach,
  };
  return Object.entries(sections).map(([key, title]) => {
    const field = key as keyof typeof sections;
    const suggestion = ai?.[field];
    return { field, title, text: base[field], suggestion };
  });
}
