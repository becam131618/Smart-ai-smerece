import { z } from "zod";
import { lanes, profile, internalTool, type Kind } from "./operations.ts";

// Each role prepares a draft. No credentials or live side effects are part of this contract.
const contracts: Record<Kind, [string, string]> = {
  market: [
    "Phạm vi khảo sát",
    "Ghi nguồn, ngày và phân biệt giả thuyết với quan sát",
  ],
  source: [
    "Nhu cầu sản phẩm",
    "Đối chiếu xuất xứ, điều kiện hợp tác và độ tin cậy",
  ],
  analysis: [
    "Danh sách ứng viên",
    "So sánh rủi ro và tiêu chí chọn, nêu rõ dữ liệu chưa kiểm chứng",
  ],
  strategy: [
    "Sản phẩm hoặc dịch vụ",
    "Chỉ rõ khách hàng, kênh, thông điệp và cách đo",
  ],
  content: [
    "Thông điệp và người đọc",
    "Bản thảo có mục tiêu, kênh và danh sách thông tin cần xác minh",
  ],
  calendar: [
    "Nội dung dự kiến",
    "Ghép mỗi bài với mốc và kênh, không đăng thật",
  ],
  sales: [
    "Nội dung và đề nghị bán",
    "Nêu cách tư vấn, giới hạn cam kết và điều kiện chuyển đổi",
  ],
  report: [
    "Dữ liệu được phép đọc",
    "Nêu kỳ đo, nguồn và khoảng trống, tách dự báo khỏi thực thu",
  ],
  intake: ["Yêu cầu dịch vụ", "Liệt kê người dùng và phạm vi bàn giao"],
  spec: ["Yêu cầu đã xác nhận", "Gắn yêu cầu với tiêu chí nghiệm thu"],
  design: [
    "Luồng người dùng",
    "Mô tả màn hình và trạng thái ở desktop và mobile",
  ],
  code: [
    "Đặc tả và thiết kế",
    "Liệt kê module, giao diện và tiêu chí chạy thử, chưa sinh mã",
  ],
  test: [
    "Đặc tả và bản thử nếu có",
    "Từng ca có đầu vào, kỳ vọng và điều kiện chặn",
  ],
  deploy: [
    "Bản đã kiểm thử",
    "Nêu phương án triển khai và phục hồi, không xuất bản",
  ],
  handoff: [
    "Danh sách nghiệm thu",
    "Đối chiếu phạm vi bàn giao và phần chưa hoàn tất",
  ],
  maintain: ["Hồ sơ bàn giao", "Xác định lịch kiểm tra và người tiếp nhận"],
};
export function capability(kind: Kind, mode?: string) {
  const [input, check] = contracts[kind];
  const control =
    kind !== "analysis"
      ? ""
      : mode === "affiliate"
        ? " · Xác minh điều kiện tham gia và hoa hồng, không nhập kho"
        : mode === "retail"
          ? " · Kiểm tra vốn, chi phí, tồn kho và rủi ro nhập hàng"
          : "";
  return {
    ...profile(kind),
    researchTool: kind === "market" ? "market.report" : null,
    input,
    completion: check + control,
    permission: internalTool.permission,
    attempts: internalTool.attempts,
    status: ["deploy", "handoff", "maintain"].includes(kind)
      ? "B · Soạn thủ công, cần người duyệt"
      : "B/C · Thủ công hoặc quy tắc khi đủ hồ sơ, cần người duyệt",
    approval: true,
    inputSchema: "goal | approved:v1",
    outputSchema: "draft:v1",
  };
}
const uuid = z.uuid();
export const handoff = z
  .strictObject({
    schema: z.literal(1),
    goal: uuid,
    source: uuid,
    office: uuid,
    staff: z.number().int(),
    kind: z.enum([...lanes.business, ...lanes.web]),
    version: z.number().int().positive(),
    provider: z.enum(["manual", "fixture", "rules", "ai", "observed"]),
    at: z.iso.datetime({ offset: true }),
    text: z.string().trim().min(1).max(2000),
    sample: z.boolean(),
    verified: z.literal(false),
    approvedVersion: z.number().int(),
    approvedBy: uuid,
    approvedAt: z.iso.datetime({ offset: true }),
    missing: z.array(z.string()),
    restriction: z.literal("draft"),
  })
  .refine(
    (x) =>
      x.approvedVersion === x.version &&
      profile(x.kind).id === x.staff &&
      (x.provider !== "fixture" || x.sample),
  );
export function readHandoff(
  input: unknown,
  goal: string,
  office: string,
  previous: string,
) {
  const x = handoff.parse(input);
  if (x.goal !== goal || x.office !== office || x.source !== previous)
    throw Error("denied");
  // The draft stays internal. Do not convert free text into provider instructions.
  return x;
}
