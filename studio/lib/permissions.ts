export const labels = {
  owner: "Chủ nền tảng", workspace_owner: "Chủ văn phòng",
  manager: "Quản lý", member: "Thành viên", viewer: "Chỉ xem",
};
export const grants = {
  "finance.summary": "Xem tổng quan tài chính",
  "finance.read": "Xem sổ và tổng quan",
  "finance.write": "Ghi thu chi và dự toán",
  "finance.void": "Hủy bút toán",
  "finance.debt": "Quản lý công nợ",
  "tools.use": "Sử dụng công cụ",
};
export function manages(user?: {role:string}) {
  return user?.role === "manager" || user?.role === "workspace_owner";
}
export function ledgerPermission(kind:string) {
  return kind === "void" ? "finance.void" : ["income","expense"].includes(kind) ? "finance.write" : "finance.debt";
}
