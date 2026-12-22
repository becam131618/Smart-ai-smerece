export const failureKinds = [
  "offline",
  "timeout",
  "access",
  "missing",
  "limited",
  "server",
  "http",
  "large",
  "mismatch",
  "incomplete",
  "network",
  "unknown",
] as const;
export type FailureKind = (typeof failureKinds)[number];

const guidance: Record<FailureKind, [string, string]> = {
  offline: [
    "Thiết bị báo ngoại tuyến",
    "Kiểm tra Wi-Fi hoặc dữ liệu di động rồi thử lại.",
  ],
  timeout: [
    "Quá 9 giây chờ phản hồi",
    "Kiểm tra kết nối rồi thử lại khi mạng ổn định.",
  ],
  access: [
    "Máy chủ từ chối truy cập",
    "Mở sản phẩm trên sàn để kiểm tra quyền xem. Chỉ dùng bản lưu của trang công khai.",
  ],
  missing: [
    "Không tìm thấy trang sản phẩm",
    "Kiểm tra lại liên kết trong kho. Trang có thể đã chuyển hoặc bị gỡ.",
  ],
  limited: [
    "Máy chủ giới hạn lượt đọc",
    "Chờ một thời gian rồi thử lại riêng sản phẩm này.",
  ],
  server: [
    "Máy chủ báo lỗi",
    "Thử lại sau hoặc đối chiếu bằng bản lưu Safari mới.",
  ],
  http: [
    "Máy chủ trả về phản hồi lỗi",
    "Mở trang gốc để kiểm tra đường dẫn rồi thử lại.",
  ],
  large: [
    "Trang vượt giới hạn 6 MB",
    "Mở trang chi tiết của một sản phẩm và đối chiếu giá trực tiếp trên sàn.",
  ],
  mismatch: [
    "Mã sản phẩm không khớp",
    "Đối chiếu cửa hàng, mã và phân loại với liên kết trong kho.",
  ],
  incomplete: [
    "Thiếu dữ liệu sản phẩm hợp lệ",
    "Mở trang công khai, chờ hiện tên, ảnh và giá rồi lưu lại bằng Safari.",
  ],
  network: [
    "Không đọc được trang trực tiếp",
    "Trình duyệt không cho biết nguyên nhân. Kiểm tra mạng, mở trang gốc hoặc dùng bản lưu Safari.",
  ],
  unknown: [
    "Chưa rõ nguyên nhân",
    "Thử đọc lại hoặc mở sản phẩm gốc để đối chiếu.",
  ],
};
export function failureHelp(kind: FailureKind = "unknown") {
  const [title, action] = guidance[kind];
  return { title, action };
}
export class SourceReadError extends Error {
  constructor(
    readonly kind: FailureKind,
    message?: string,
  ) {
    const { title, action } = failureHelp(kind);
    super(message ?? title + ". " + action);
  }
}
export function failureKind(error: unknown): FailureKind {
  return error instanceof SourceReadError ? error.kind : "unknown";
}
export function responseFailure(status: number): FailureKind {
  if (status === 401 || status === 403) return "access";
  if (status === 404 || status === 410) return "missing";
  if (status === 429) return "limited";
  return status >= 500 ? "server" : "http";
}
