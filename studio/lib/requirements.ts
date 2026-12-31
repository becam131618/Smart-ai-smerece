import { normalize } from "./catalog.ts";
import type { Kind } from "./operations.ts";

export function constraints(
  raw: string,
  budget?: string | null,
  deadline?: string | null,
) {
  const folded = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d");
  const amounts = Array.from(
    folded.matchAll(
      /(\d+(?:[.,]\d+)*)\s*(trieu|tr\b|ty\b|nghin|ngan|k\b|dong|vnd|d\b)/g,
    ),
  );
  const values = amounts.map(
    ([, n, u]) =>
      Number(n.replace(/[.,](?=\d{3}(?:[.,]|$))/g, "").replace(",", ".")) *
      (/^tr/.test(u)
        ? 1e6
        : u === "ty"
          ? 1e9
          : /nghin|ngan|^k/.test(u)
            ? 1e3
            : 1),
  );
  if (budget) values.push(Number(budget));
  if (new Set(values).size > 1 || values.some((v) => !Number.isSafeInteger(v)))
    throw Error("budget");
  const times = Array.from(
    folded.matchAll(
      /\b(?:(?:\d+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)\s*(?:ngay|tuan|thang|gio)|\d{1,2}[/.-]\d{1,2}[/.-]\d{4})\b/g,
    ),
  );
  if (
    new Set(times.map((x) => x[0])).size > 1 ||
    (!deadline && /han chot chua ro|chua ro thoi han/.test(folded))
  )
    throw Error("deadline");
  const original = (m: RegExpMatchArray | undefined) =>
    m ? raw.slice(m.index!, m.index! + m[0].length) : null;
  return {
    budget: budget ?? original(amounts[0]),
    deadline: deadline ?? original(times[0]),
  };
}
export function scopeOf(
  t: string,
  web: boolean,
  mode: string,
  deadline: string | null,
) {
  const report = /bao cao|hieu qua|danh gia chien dich/.test(t);
  const marketing = /marketing|chien luoc/.test(t);
  const content = /noi dung|bai viet/.test(t);
  const schedule = /lich dang|len lich/.test(
    t.replace(/khong (?:can )?(?:len lich|lich dang)/g, ""),
  );
  const existing = /da co|co san|san pham san co/.test(t);
  const sourcing =
    /tim (?:kiem )?(?:san pham|nguon)|nguon hang|nhap kho/.test(t) ||
    (!existing && ["retail", "affiliate"].includes(mode));
  if (report && /chua co (?:du lieu|so lieu)|thieu so lieu/.test(t))
    throw Error("evidence");
  if (web) {
    const edit =
      /giao dien|ui ux/.test(t) &&
      !/tron goi|hoan chinh|lap trinh|ban giao|xay dung/.test(t);
    if (edit)
      return {
        allowed: ["spec", "design", "test"] as Kind[],
        required: ["design"] as Kind[],
      };
    return {
      allowed: [
        "intake",
        "spec",
        "design",
        "code",
        "test",
        "handoff",
      ] as Kind[],
      required: [
        "intake",
        "spec",
        "design",
        "code",
        "test",
        "handoff",
      ] as Kind[],
    };
  }
  const required: Kind[] = [];
  if (report && !sourcing && !content)
    return { required: ["report"] as Kind[], allowed: ["report"] as Kind[] };
  if (sourcing) required.push("source", "analysis");
  if (marketing) required.push("strategy");
  if (content) required.push("content");
  if (
    schedule ||
    (content && deadline && /ke hoach/.test(t) && !t.includes("khong len lich"))
  )
    required.push("calendar");
  if (report) required.push("report");
  if (!required.length) {
    if (/thi truong/.test(t)) required.push("market");
    else if (/phan tich san pham/.test(t)) required.push("analysis");
    else if (/tu van|ban hang/.test(t)) required.push("sales");
    else throw Error("clarify");
  }
  return {
    required,
    allowed: sourcing ? ["market" as const, ...required] : required,
  };
}

// Safe vocabulary projection preserves negations and order but omits identifiers and numbers.
const dictionary = new Set(
  normalize(
    "tôi cần chỉ đã có sẵn tìm kiếm chọn so sánh sản phẩm nguồn hàng nhập kho không vốn tự bán kinh doanh tiếp thị liên kết hoa hồng affiliate bán lẻ marketing chiến lược nội dung soạn viết lên lịch đăng kế hoạch nháp báo cáo hiệu quả chiến dịch dữ liệu phân tích đánh giá thị trường chi phí tồn rủi ro khách hàng tư vấn dịch vụ thiết kế xây dựng làm website web landing page giao diện cải thiện ui ux hoàn chỉnh bàn giao lập trình kiểm thử bảo trì mới cũ kênh ngày tuần tháng chưa xác minh",
  ).split(" "),
);
export const vocabulary = (t: string) =>
  (t.toLowerCase().match(/[\p{L}]+/gu) ?? [])
    .filter((w) => dictionary.has(normalize(w)) && /^[a-zÀ-ỹ]+$/u.test(w))
    .slice(0, 80);

// A model may identify the deliverable without listing its mandatory prerequisites.
// Only close known dependency edges. Never substitute an unrelated deliverable.
export function completeSteps(outcome: Kind, options: string[]) {
  const core = options[0].split(",") as Kind[];
  if (outcome === core.at(-1)) return core;
  if (outcome === "source" && core.join(",") === "source,analysis") return core;
  return [outcome];
}

export const risks = {
  commission:
    "Kiểm tra điều kiện nhận hoa hồng trước khi giới thiệu để tránh chọn nguồn không đủ điều kiện",
  inventory: "So vốn, giá nhập và rủi ro tồn kho trước khi chọn hàng",
  audience:
    "Xác định người đọc trước khi chốt thông điệp để tránh nhắm sai khách hàng",
  evidence:
    "Đối chiếu nguồn trước khi kết luận để tránh nhầm dự báo với kết quả",
  usability: "Duyệt luồng giao diện trước để giảm chi phí làm lại",
  delivery:
    "Kiểm thử bản chạy trước khi bàn giao để phát hiện chức năng còn thiếu",
  timing:
    "Duyệt bản thảo trước khi xếp lịch để tránh đưa nội dung sai lên kênh",
};

export const outcomes = {
  "Nghiên cứu thị trường": "market",
  "Tìm nguồn": "source",
  "Đánh giá sản phẩm": "analysis",
  "Chiến lược Marketing": "strategy",
  "Viết nội dung": "content",
  "Lịch đăng": "calendar",
  "Tư vấn bán hàng": "sales",
  "Báo cáo hiệu quả": "report",
  "Yêu cầu website": "intake",
  "Đặc tả web": "spec",
  "Giao diện UI UX": "design",
  "Lập trình": "code",
  "Kiểm thử": "test",
  "Triển khai": "deploy",
  "Website hoàn chỉnh": "handoff",
  "Bảo trì": "maintain",
} as const;
