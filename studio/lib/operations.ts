import { normalize, staff } from "./catalog.ts";

export const lanes = {
  business: [
    "market",
    "source",
    "analysis",
    "strategy",
    "content",
    "calendar",
    "sales",
    "report",
  ],
  web: [
    "intake",
    "spec",
    "design",
    "code",
    "test",
    "deploy",
    "handoff",
    "maintain",
  ],
} as const;
export type Lane = keyof typeof lanes;
export type Kind = (typeof lanes)[Lane][number];

// Position in the existing staff directory, then the required deliverable.
export const briefs: Record<Kind, [number, string]> = {
  market: [1, "Nghiên cứu thị trường và nhu cầu"],
  source: [2, "Danh sách nguồn hàng có xuất xứ"],
  analysis: [2, "Phân tích và đề xuất sản phẩm"],
  strategy: [4, "Chiến lược Marketing"],
  content: [3, "Bản nháp nội dung bán hàng"],
  calendar: [4, "Lịch đăng dự kiến"],
  sales: [5, "Phương án bán hàng hoặc Affiliate"],
  report: [6, "Báo cáo hiệu quả và dữ liệu còn thiếu"],
  intake: [0, "Yêu cầu website"],
  spec: [6, "Phân tích phạm vi và tiêu chí nghiệm thu"],
  design: [3, "Đề cương thiết kế UI/UX"],
  code: [2, "Kế hoạch lập trình"],
  test: [6, "Kịch bản kiểm thử"],
  deploy: [0, "Phương án triển khai"],
  handoff: [5, "Danh sách bàn giao"],
  maintain: [2, "Lịch bảo trì"],
};

export function classify(request: string, choice: string) {
  const text = normalize(request);
  if (!text) throw Error("clarify");
  if (choice === "business" || choice === "web") return choice;
  const web = /\b(web|website|landing page|trang web)\b/.test(text);
  const trade =
    /\b(affiliate|nguon hang|san pham|marketing|ban hang|thi truong|kinh doanh|noi dung)\b/.test(
      text,
    );
  if (web === trade) throw Error("clarify");
  return web ? "web" : "business";
}

export const internalTool = {
  id: "internal",
  effect: "internal-write",
  permission: "tools.use",
  attempts: 3,
  connection: "PostgreSQL",
  capability: "draft",
  timeoutMs: null,
} as const;

export function profile(kind: Kind) {
  const [id, deliverable] = briefs[kind];
  return {
    id,
    name: staff[id],
    kind,
    deliverable,
    room: lanes.web.some((k) => k === kind) ? "web" : "business",
    read: ["request", "approvedInput"],
    write: ["draft"],
    tools: [internalTool.id],
  };
}

export const states = {
  plan: "Chờ duyệt kế hoạch",
  waiting: "Chờ điều kiện",
  ready: "Sẵn sàng",
  running: "Đang thực hiện",
  review: "Chờ duyệt kết quả",
  done: "Hoàn thành",
  paused: "Tạm dừng",
  failed: "Thất bại",
  cancelled: "Đã hủy",
};
export const actions = {
  clarify:"Làm rõ mục tiêu",
  adopt:"Chọn đề xuất AI",
  create: "Lập kế hoạch",
  approve: "Duyệt kế hoạch",
  start: "Bắt đầu bước",
  pause: "Tạm dừng",
  resume: "Tiếp tục",
  submit: "Nộp kết quả",
  fixture: "Nộp mẫu thử (fixture)",
  fail: "Báo lỗi",
  retry: "Thử lại",
  accept: "Duyệt kết quả",
  reject: "Yêu cầu làm lại",
  cancel: "Hủy mục tiêu",
};
type Output = {
  text: string;
  sample: boolean;
  version: number;
  provider: string;
  approvedVersion?: number;
};
type Step = {
  id: string;
  kind: Kind;
  staff: number;
  state: keyof typeof states;
  attempts: number;
  runner?: string;
  start?: string;
  end?: string;
  error?: string;
  input?: Output;
  output?: Output;
};
export type Objective = {
 dispatch_ready:boolean; automatic:boolean|null; problem:string|null; due:Date|null; lease:Date|null; heartbeat:Date|null; alive:boolean;
 history_count:string;visible_bytes:string;historyPage:number;historyFilter:{runState:string;step:string;since:string};
 executions:{started:string;background:boolean;id:string;step:string;status:string;tool:string;origin:string;task_version:number;model:string|null;tokens_in:number|null;tokens_out:number|null;ms:number|null;error_code:string|null;text:string|null}[];
 creator:string;
 runs:{id:string;expected:number;model:string;status:string;expired:boolean;ms:number|null;error_code:keyof typeof import("./planner").notices|null;result:import("./planner").Proposal|null;usage:{tokensIn:number|null;tokensOut:number|null}|null}[];
  id: string;
  title: string;
  request: string;
  department: Lane;
  mode: string | null;
  version: number;
  success: string | null;
  limits: string | null;
  priority: string | null;
  deadline: Date | null;
  budget: string | null;
  state: keyof typeof states;
  steps: Step[];
  position: number;
  plan_version: number;
  journal: {
    version: number;
    action: keyof typeof actions;
    at: string;
    step?: Step;
  }[];
};
