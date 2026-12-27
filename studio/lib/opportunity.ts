import type { Scenario, estimate } from "./profit.ts";

type Input = {
  plan?: Scenario;
  result: ReturnType<typeof estimate>;
  price: string;
  sold: number | null;
  rating: number | null;
  stock: string;
};

export function opportunity({ plan, result, price, sold, rating, stock }: Input) {
  const reasons: string[] = [];
  if (stock === "Hết hàng") reasons.push("Đã xác nhận hết hàng. Cần kiểm tra lại tồn kho.");
  if (result && result.profit <= 0)
    reasons.push(result.profit < 0 ? "Phương án đã lưu dự kiến lỗ." : "Phương án chỉ hòa vốn.");
  if (reasons.length) return { score: 0, reasons };
  if (!plan || !result) return {
    score: null,
    reasons: ["Lưu phương án lợi nhuận để tính điểm."],
  };

  // Cùng mẫu số cho tự bán và tiếp thị liên kết, không dùng tổng lãi tuyệt đối.
  const total = BigInt(plan.price) * BigInt(plan.orders);
  const margin = Number(result.profit * BigInt(10000) / total) / 100;
  const earnings = Math.min(40, Math.round(margin * 2));
  const sales = sold === null ? 0 : sold >= 1000 ? 20 : sold >= 100 ? 15 :
    sold >= 10 ? 10 : sold > 0 ? 5 : 0;
  const stars = rating === null ? 0 : Math.round(rating * 4);
  const inventory = stock === "Còn hàng" ? 10 : 0;
  const samePrice = plan.price === price;
  // Sau khi giảm 20% số đơn (làm tròn xuống), vẫn phải có lãi.
  const reduced = BigInt(plan.orders) * BigInt(4) / BigInt(5);
  const resilient = reduced * result.unit > BigInt(plan.ads);
  const risk = (samePrice ? 5 : 0) + (resilient ? 5 : 0);
  reasons.push(
    "Lợi nhuận " + earnings + "/40 · Lãi sau quảng cáo bằng " +
      margin.toLocaleString("vi-VN") + "% giá trị đơn hàng.",
    "Lượt bán " + sales + "/20 · " + (sold === null ? "Chưa có dữ liệu." :
      sold.toLocaleString("vi-VN") + " đã bán tích lũy."),
    "Đánh giá " + stars + "/20 · " + (rating === null ? "Chưa có dữ liệu." :
      rating.toLocaleString("vi-VN") + "/5 sao."),
    "Tồn kho " + inventory + "/10 · " + (inventory ? "Lần kiểm tra gần nhất báo còn hàng." :
      "Chưa xác nhận còn hàng."),
    "Rủi ro " + risk + "/10 · " + (samePrice ? "Giá tính khớp báo cáo. " : "Giá tính khác báo cáo. ") +
      (resilient ? "Vẫn lãi" : "Không còn lãi") + " nếu chỉ đạt " +
      reduced.toLocaleString("vi-VN") + " đơn với cùng ngân sách quảng cáo.",
  );
  return { score: earnings + sales + stars + inventory + risk, reasons };
}
