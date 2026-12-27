import { forecast, forecastKeys } from "./finance.ts";
import { sections } from "./brief.ts";
import { z } from "zod";
export const channelGuide = {
  Facebook: "Thử hai cách giới thiệu trong bài đăng. So sánh số cuộc trò chuyện có nhu cầu thực.",
  TikTok: "Thử video minh họa cách sử dụng. Theo dõi lượt mở trang sản phẩm và đơn thành công.",
  Zalo: "Chỉ tư vấn người đã đồng ý nhận tin. Theo dõi số phản hồi và đơn được xác nhận.",
  YouTube: "Thử video hướng dẫn hoặc so sánh. Đo lượt nhấp từ mô tả và đơn thành công.",
  Website: "Thử hai tiêu đề trên trang sản phẩm. Đo tỷ lệ từ lượt truy cập đến đơn thành công.",
};

const channels = Object.keys(channelGuide);
type Field = [
  string,
  string,
  ("text" | "memo" | "money" | "date" | "url" | "score" | "time" | "email")?,
  string[]?,
  boolean?,
];
type Room = { stage: number; lead: number; title: string; fields: Field[] };
export const rooms: Record<string, Room> = {
  market: {
    stage: 0,
    lead: 1,
    title: "Phiếu quan sát thị trường",
    fields: [
      ["segment", "Nhóm người mua"],
      ["signal", "Nhu cầu và dấu hiệu xu hướng", "memo"],
      ["reference", "Nguồn khảo sát", "url"],
      ["date", "Ngày quan sát", "date"],
    ],
  },
  source: {
    stage: 0,
    lead: 2,
    title: "Sản phẩm đề xuất",
    fields: [
      ["name", "Tên sản phẩm"],
      ["link", "Trang sản phẩm gốc", "url"],
      ["image", "Địa chỉ ảnh HTTPS từ nguồn", "url"],
      ["price", "Giá bán (đồng)", "money"],
      ["supplier", "Nhà cung cấp"],
    ],
  },
  analysis: {
    stage: 1,
    lead: 2,
    title: "Đánh giá trước khi duyệt",
    fields: [
      ["demand", "Nhu cầu", "score"],
      ["quality", "Độ tin cậy của nguồn", "score"],
      ["fit", "Phù hợp với khách hàng", "score"],
      ["risk", "Điểm cần kiểm tra", "memo"],
      ...Object.entries(sections).map(([key, label]): Field =>
        [key, label, "memo", undefined, true]),
    ],
  },
  strategy: {
    stage: 2,
    lead: 4,
    title: "Định hướng tiếp thị",
    fields: [
      ["audience", "Đối tượng mục tiêu", "memo"],
      ["promise", "Thông điệp chính", "memo"],
      ["goal", "Mục tiêu đo lường"],
      ["approach", "Cách thử nghiệm", "memo", undefined, true],
      ["channel", "Kênh ưu tiên", "text", channels, true],
      ["ads", "Ngân sách quảng cáo (đồng)", "money", undefined, true],
    ],
  },
  campaign: {
    stage: 2,
    lead: 4,
    title: "Thông tin chiến dịch",
    fields: [
      ["name", "Tên chiến dịch"],
      [
        "channel",
        "Kênh tiếp thị",
        "text",
        channels,
      ],
      ["start", "Ngày bắt đầu", "date"],
      ["end", "Ngày kết thúc", "date"],
      ["goal", "Mục tiêu chiến dịch", "text", undefined, true],
    ],
  },
  content: {
    stage: 2,
    lead: 3,
    title: "Biên tập bản thảo",
    fields: [
      ["headline", "Tiêu đề"],
      ["body", "Nội dung bài viết", "memo"],
      ["cta", "Lời kêu gọi hành động"],
    ],
  },
  calendar: {
    stage: 2,
    lead: 4,
    title: "Lên lịch dự kiến",
    fields: [
      ["day", "Ngày đăng", "date"],
      ["time", "Giờ Việt Nam", "time"],
      ["channel", "Kênh đăng"],
    ],
  },
  website: {
    stage: 2,
    lead: 3,
    title: "Thiết kế trang giới thiệu",
    fields: [
      ["title", "Tiêu đề trang"],
      ["copy", "Mô tả sản phẩm", "memo"],
      ["button", "Nội dung liên kết mua hàng"],
    ],
  },
  finance: {
    stage: 2,
    lead: 6,
    title: "Dự toán chi phí",
    fields: [
      ["ads", "Ngân sách quảng cáo (đồng)", "money"],
      ["production", "Chi phí sản xuất (đồng)", "money"],
      ["other", "Chi phí khác (đồng)", "money"],
      ["mode", "Hình thức bán", "text", ["Bán trực tiếp", "Tiếp thị liên kết"], true],
      ["price", "Đơn giá (đồng)", "money", undefined, true],
      ["cost", "Giá vốn mỗi sản phẩm (đồng)", "money", undefined, true],
      ["rate", "Phí hoặc hoa hồng (%)", "text", undefined, true],
      ["variable", "Chi phí biến đổi khác mỗi sản phẩm (đồng)", "money", undefined, true],
      ["quantity", "Sản lượng dự kiến", "text", undefined, true],
      ["opening", "Số dư đầu kỳ (đồng)", "money", undefined, true],
      ["payDay", "Ngày chi dự kiến", "date", undefined, true],
      ["receiveDay", "Ngày thu dự kiến", "date", undefined, true],
    ],
  },
  customers: {
    stage: 3,
    lead: 5,
    title: "Hồ sơ nhu cầu",
    fields: [
      ["alias", "Bí danh khách hàng"],
      ["need", "Nhu cầu và ngân sách", "memo"],
      ["status", "Trạng thái tư vấn", "text", ["Mới", "Đang tư vấn", "Hẹn lại", "Quan tâm", "Ngừng liên hệ"], true],
      ["channel", "Kênh tiếp nhận", "text", channels, true],
      ["next", "Ngày chăm sóc tiếp theo", "date", undefined, true],
    ],
  },
  sales: {
    stage: 3,
    lead: 5,
    title: "Soạn hội thoại tư vấn",
    fields: [
      ["question", "Câu hỏi của khách", "memo"],
      ["answer", "Phản hồi dự kiến", "memo"],
      ["objection", "Băn khoăn của khách", "memo"],
      ["reply", "Cách xử lý", "memo"],
    ],
  },
};
export function safeLink(value?: string) {
  try {
    const u = new URL(value || "");
    if (u.protocol === "https:" && !u.username && !u.password) return u.href;
  } catch {}
}
export function parseSheet(room: string, form: FormData) {
  if (!Object.hasOwn(rooms, room)) throw Error();
  const values: Record<string, string> = {};
  for (const [key, , kind, options, optional] of rooms[room].fields) {
    const raw = form.get(key);
    if (optional && (raw === null || (typeof raw === "string" && !raw.trim()))) continue;
    const value = z
      .string()
      .trim()
      .min(1)
      .max(kind === "memo" && optional ? 800 : kind === "memo" || kind === "url" ? 2000 : 160)
      .parse(raw);
    if (options && !options.includes(value)) throw Error();
    if (kind === "date") z.iso.date().parse(value);
    if (kind === "time") z.iso.time({ precision: -1 }).parse(value);
    if (kind === "url" && !safeLink(value)) throw Error();
    if (kind === "score" && !/^[1-5]$/.test(value)) throw Error();
    if (kind === "money" && !/^\d{1,12}$/.test(value)) throw Error();
    values[key] = value;
  }
  if (room === "campaign" && values.end < values.start) throw Error();
  if (room === "finance" && forecastKeys.some(key => values[key])) {
    if (values.mode === "Tiếp thị liên kết") delete values.cost;
    if (!forecast(values)) throw Error();
  }
  return values;
}
export const money = (value: number) => value.toLocaleString("vi-VN") + " ₫";
export const roomKeys = (stage: number) =>
  Object.keys(rooms).filter((k) => rooms[k].stage === stage);
