// Dùng lại bộ chuẩn hóa tìm kiếm của Vite (src/model.ts).
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d")
    .replace(/[^a-z0-9_-]+/g, " ")
    .trim();
export const office = [
  ["home", "Tổng quan", "Hoạt động của văn phòng"],
  ["director", "Giám đốc AI", "Điều phối và kiểm duyệt nhiệm vụ"],
  ["staff", "Nhân viên AI", "Phân công chuyên môn"],
  ["market", "Nghiên cứu thị trường", "Xác định nhu cầu và xu hướng"],
  ["source", "Tìm kiếm nguồn hàng", "Ghi nhận sản phẩm và đường dẫn gốc"],
  ["analysis", "Phân tích sản phẩm", "Xem nguồn, giá bán và chọn sản phẩm"],
  [
    "strategy",
    "Chiến lược marketing",
    "Xác định khách hàng, kênh và ngân sách",
  ],
  ["campaign", "Quản lý chiến dịch", "Tổ chức kế hoạch theo sản phẩm đã duyệt"],
  ["content", "Xưởng sản xuất nội dung", "Chuẩn bị thông điệp và bản thảo"],
  ["calendar", "Lịch đăng bài", "Lập lịch theo kênh bán hàng"],
  ["sales", "Tư vấn bán hàng", "Soạn kịch bản và liên kết mua hàng"],
  [
    "website",
    "Thiết kế website",
    "Phòng thiết kế độc lập cho trang bán hàng và tên miền",
  ],
  ["customers", "Quản lý khách hàng", "Theo dõi nhu cầu và lịch sử liên hệ"],
  ["finance", "Tài chính", "Theo dõi chi phí, đơn hàng và hoa hồng"],
  ["tools", "Tích hợp công cụ", "Kết nối sàn và dịch vụ AI"],
  ["settings", "Gói thuê và cài đặt", "Tài khoản và hạn mức văn phòng"],
  ["tasks", "Công việc", "Theo dõi nhiệm vụ và hàng chờ duyệt"],
];
export const owner = [
  ["home", "Tổng quan hệ thống", "Hoạt động quản trị"],
  ["offices", "Quản lý văn phòng", "Điều chỉnh quyền và giới hạn nhiệm vụ"],
  ["accounts", "Quản lý tài khoản", "Danh sách tài khoản và vai trò"],
  ["access", "Cấp và thu hồi quyền", "Khóa hoặc mở quyền theo văn phòng"],
  ["plans", "Quản lý gói thuê", "Thiết lập bảng giá và thời hạn"],
  ["limits", "Quản lý hạn mức", "Giới hạn nhiệm vụ chưa hoàn thành"],
  [
    "staff",
    "Quản lý nhân viên AI",
    "Cấu hình vai trò và công cụ của từng nhân viên",
  ],
  ["api", "Quản lý API", "Quản lý kết nối và giám sát dịch vụ"],
  ["scripts", "Quản lý Script", "Kiểm duyệt phiên bản kịch bản tự động"],
  ["workflow", "Quản lý Workflow", "Thiết lập quy trình và các điểm duyệt"],
  ["cost", "Chi phí vận hành", "Đối soát chi phí hạ tầng và dịch vụ AI"],
  ["audit", "Nhật ký hệ thống", "100 sự kiện gần nhất"],
  ["security", "Cài đặt bảo mật", "Phiên và quyền truy cập"],
];
export const staff = [
  "Giám đốc điều hành",
  "Nghiên cứu thị trường",
  "Quản lý sản phẩm",
  "Sản xuất nội dung",
  "Marketing",
  "Bán hàng và chăm sóc khách hàng",
  "Phân tích kinh doanh",
];
export const stages = [
  "Tìm nguồn hàng",
  "Duyệt sản phẩm",
  "Lập kế hoạch bán",
  "Tư vấn",
  "Hoàn thành",
];
export const actions: Record<string, string> = {
  delegate: "Giao thành viên", submit: "Gửi kiểm duyệt",
  assign: "Phân công",
  create: "Tạo nhiệm vụ",
  save: "Cập nhật hồ sơ",
  scan: "Tìm nguồn hàng",
  plan: "Lưu phương án lợi nhuận",
  tiki: "Kiểm tra Tiki",
  pause: "Tạm dừng",
  resume: "Tiếp tục",
  approve: "Duyệt",
  reject: "Từ chối sản phẩm · Trả về Nguồn",
};

export const officeGroups = [
  ["Văn phòng", ["home", "director", "staff", "tasks"]],
  ["Kinh doanh", ["market", "source", "analysis", "strategy", "content", "calendar", "sales"]],
  ["Dịch vụ", ["website"]],
  ["Quản lý", ["finance", "tools", "settings"]],
] as const;
const shortNames: Record<string, string> = {
  market: "Thị trường", source: "Nguồn hàng", analysis: "Sản phẩm",
  strategy: "Marketing", content: "Xưởng nội dung", sales: "Bán hàng",
  tools: "Tích hợp", settings: "Cài đặt",
};
export const officeMenu = officeGroups.flatMap(([group, keys]) =>
  keys.map(key => [key, shortNames[key] ?? office.find(([id]) => id === key)![1], group])
);
export const officeParent = (key: string) =>
  key === "campaign" ? "strategy" : key === "customers" ? "sales" : key;
