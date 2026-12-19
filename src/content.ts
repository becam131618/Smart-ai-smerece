import { purchase } from "./model";
import { normalize, type Draft, type Product } from "./model";
import { money } from "./services";

function details(p: Product) {
  const { link, affiliate } = purchase(p);
  return {
    code: p.code,
    name: p.name,
    price: p.price,
    category: p.category,
    link,
    affiliate: !!affiliate,
    sample: p.origin === "Mẫu" || !!p.research?.sample,
  };
}
export function current(d: Draft, p?: Product) {
  if (!p) return false;
  const info = details(p);
  return (Object.keys(info) as (keyof typeof info)[]).every(
    (k) => info[k] === d[k],
  );
}
export function compose(
  p: Product,
  format: Draft["format"],
  highlight: string,
  audience: string,
): Draft {
  const subject = p.name;
  const scene = audience.trim() || "người đang tìm mua " + subject;
  const feature = highlight.trim();
  const hashtags = [subject, p.category]
    .map((s) => normalize(s).replace(/[^a-z0-9]/g, ""))
    .filter(Boolean)
    .map((s) => "#" + s)
    .join(" ");
  const price = "Giá tham khảo " + money(p);
  const focus =
    feature ||
    "Hãy kiểm tra thông số và lựa chọn phiên bản phù hợp trước khi đặt hàng.";
  const script = feature
    ? "Quay cận cảnh để minh họa điểm nổi bật sau. " + feature
    : "Quay cận cảnh sản phẩm ở hai góc và minh họa một thao tác sử dụng thực tế.";
  const templates = {
    "YouTube Shorts": [
      "0–3 giây · " + subject + " có hợp với bạn?",
      "3–15 giây · " + script,
      "15–25 giây · Nêu một tiêu chí chọn mua cho " +
        scene +
        ". " +
        price +
        ".",
      "25–30 giây · Bạn muốn xem thử tính năng nào? #Shorts",
    ],
    "Tư vấn khách hàng": [
      "Chào bạn, bạn định dùng " + subject + " trong hoàn cảnh nào?",
      price + ". " + focus,
      "Nếu mức giá này vượt ngân sách, bạn cho mình biết khoảng giá để mình tìm lựa chọn khác nhé.",
    ],
    "Bài Facebook": [
      "Bạn đang cân nhắc " + subject + "?",
      "Gợi ý cho " + scene + ".",
      focus,
      price + ".",
      "Bạn muốn tìm hiểu thêm điều gì về mẫu này?",
      hashtags,
    ],
    "Kịch bản TikTok": [
      "0–3 giây · Mở đầu với " +
        subject +
        ". “Có nên chọn mẫu này với ngân sách " +
        money(p) +
        "?”",
      "3–12 giây · " + script,
      "12–17 giây · Cho thấy sản phẩm trong bối cảnh phù hợp với " +
        scene +
        ".",
      "17–20 giây · Hiện mã " +
        p.code +
        ". “Bạn còn thắc mắc gì? Để lại bình luận nhé!”",
      "Chú thích · " + subject + " · " + price,
      hashtags,
    ],
    "Quảng cáo": [
      subject + " | " + money(p),
      "Dành cho " + scene + ".",
      focus,
      "Xem chi tiết và kiểm tra giá hiện tại trước khi mua.",
      hashtags,
    ],
    "Câu lệnh tạo ảnh": [
      "Tạo ảnh quảng cáo dọc 4:5 cho " +
        subject +
        " theo ảnh sản phẩm tham chiếu.",
      "Bố trí trong không gian phù hợp với " +
        scene +
        ". Ánh sáng cửa sổ dịu từ bên trái, nền trung tính, chừa khoảng trống phía trên để đặt tiêu đề.",
      feature
        ? "Làm nổi bật " + feature
        : "Lấy nét vào hình dáng và bề mặt sản phẩm.",
      "Giữ đúng màu, tỷ lệ và chi tiết của mẫu. Không thêm chữ hoặc phụ kiện ngoài ảnh tham chiếu.",
    ],
    "Câu lệnh tạo video": [
      "Tạo video dọc 9:16 dài 15 giây về " +
        subject +
        " theo tư liệu tham chiếu, hướng tới " +
        scene +
        ".",
      "0–4 giây · Máy quay tiến chậm từ toàn cảnh đến sản phẩm.",
      "4–11 giây · " + script,
      "11–15 giây · Dừng ở góc chính diện, nền sạch để chèn lời kêu gọi hành động. Giữ hình dáng nhất quán, không tự thêm tính năng.",
    ],
  };
  return {
    ...details(p),
    id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
    format,
    body: templates[format].filter(Boolean).join("\n\n"),
    approved: false,
    updated: Date.now(),
  };
}
export const isPrompt = (d: Draft) => d.format.startsWith("Câu lệnh");
export function renderDraft(d: Draft) {
  const footer = isPrompt(d)
    ? ""
    : !d.link
      ? "Nhắn mình để được tư vấn về mã " + d.code + "."
      : (d.affiliate
          ? "Tôi có thể nhận hoa hồng nếu bạn mua qua liên kết này.\n"
          : "") +
        "Xem sản phẩm tại " +
        d.link;
  return [d.sample ? "[Mẫu thử nghiệm]" : "", d.body.trim(), footer]
    .filter(Boolean)
    .join("\n\n");
}
