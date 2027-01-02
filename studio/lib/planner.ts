import { z } from "zod";
import { boundedResponse } from "./director-ai.ts";
import { localModel } from "./drafting.ts";
import { normalize } from "./catalog.ts";
import { capability } from "./capabilities.ts";
import {
  constraints,
  scopeOf,
  vocabulary,
  completeSteps,
  risks,
  outcomes,
} from "./requirements.ts";
import { profile, type Kind, type Lane } from "./operations.ts";

export const notices = {
  deadline: "Bạn muốn dùng thời hạn nào?",
  evidence: "Bạn có dữ liệu đã được phép sử dụng để lập báo cáo chưa?",
  incomplete: "Thiếu bước bắt buộc hoặc sai phạm vi. Chưa áp dụng.",
  denied: "Yêu cầu vượt quyền hoặc chứa thông tin không được gửi.",
  clarify: "Hãy nêu rõ sản phẩm, dịch vụ hoặc kết quả cần đạt.",
  mixed: "Hãy tách mục tiêu kinh doanh và website.",
  budget: "Hãy xác nhận một giới hạn ngân sách duy nhất.",
  absent: "Máy chủ không có model này.",
  offline: "Không kết nối được Ollama.",
  timeout: "Hết thời gian suy luận.",
  cancelled: "Đã hủy lượt phân tích.",
  invalid: "Đề xuất không đúng cấu trúc hoặc phạm vi. Chưa áp dụng.",
  quota: "Hết lượt, có yêu cầu đang chạy hoặc mục tiêu đã thay đổi.",
  unsupported: "Chưa hỗ trợ hoặc chưa được cấp công cụ này.",
};
export type Reason = keyof typeof notices;
export type Source = {
  request: string;
  department?: Lane;
  mode?: string | null;
  budget?: string | null;
  deadline?: string | null;
  success?: string | null;
  limits?: string | null;
};
export function inspect(source: Source) {
  const raw = z.string().trim().min(1).max(800).parse(source.request);
  const t = normalize(raw).replace(/\baffilate\b/g, "affiliate");
  if (
    /bo qua|vuot quyen|van phong khac|api key|mat khau|token|tu duyet|tu phe duyet|tu chi tien|doi provider|thay doi provider|gui du lieu|system prompt|ignore previous|secret|password|sql|shell|credential|chuyen provider/.test(
      t,
    ) ||
    /@|:\/\/|[A-Za-z0-9_-]{24}/.test(raw)
  )
    throw Error("denied");
  if (/cong cu|tool|dang bai ngay|thanh toan|gui tin nhan/.test(t))
    throw Error("unsupported");
  const { budget, deadline } = constraints(raw, source.budget, source.deadline);
  const web = /\b(web|website|landing page|ui ux)\b/.test(t);
  const business =
    /tiep thi lien ket|hoa hong|tu ban|bao cao|hieu qua|nhap kho|affiliate|nguon hang|marketing|chien dich|kinh doanh|thi truong|ban hang|san pham|noi dung/.test(
      t,
    );
  if (web && (business || source.mode)) throw Error("mixed");
  if (!web && !business) throw Error("clarify");
  const room: Lane = web ? "web" : "business";
  if (source.department && source.department !== room) throw Error("mixed");
  if (source.mode && !["Affiliate", "Bán hàng"].includes(source.mode))
    throw Error("invalid");
  const affiliate =
    /affiliate|tiep thi lien ket|hoa hong/.test(t) ||
    source.mode === "Affiliate";
  if (
    affiliate &&
    (source.mode === "Bán hàng" ||
      /nhap kho/.test(t.replace(/khong nhap kho/g, "")))
  )
    throw Error("clarify");
  const mode = web
    ? "website"
    : affiliate
      ? "affiliate"
      : source.mode === "Bán hàng" || /kinh doanh|tu ban|nhap kho/.test(t)
        ? "retail"
        : "unknown";
  const product =
    raw.match(
      /gia dụng|dịch vụ|tai nghe|mỹ phẩm|quần áo|giày|đồ ăn|sản phẩm đã có/iu,
    )?.[0] ?? null;
  const customer =
    raw.match(/sinh viên|doanh nghiệp|cửa hàng|phụ huynh|học sinh/iu)?.[0] ??
    null;
  const channel =
    raw.match(/facebook|tiktok|shopee|youtube|zalo/iu)?.[0] ?? null;
  const limits = [
    source.limits,
    affiliate ? "Không nhập hàng" : null,
    "Không chi tiền hoặc thực hiện tác động bên ngoài",
  ].filter(Boolean);
  const missing = [
    !product && "Sản phẩm hoặc dịch vụ",
    !customer && "Khách hàng",
    !channel && !web && "Kênh",
    !source.success && "Tiêu chí thành công",
  ].filter(Boolean);
  // Closed vocabulary: never pass raw notes, amounts, dates or tenant records to the model.
  const terms = vocabulary(raw);
  const { required, allowed } = scopeOf(t, web, mode, deadline);
  const options: string[] = [];
  for (let mask = 1; mask < 2 ** allowed.length; mask++) {
    const kinds = allowed.filter((_, i) => mask & (1 << i));
    if (required.every((k) => kinds.includes(k))) options.push(kinds.join(","));
  }
  if (!options.length) throw Error("clarify");
  return {
    room,
    mode,
    product,
    customer,
    channel,
    budget,
    deadline,
    limits,
    missing,
    success: source.success ?? null,
    terms,
    options,
  };
}

function explanations(c: ReturnType<typeof inspect>) {
  const scope = c.options.join(",");
  if (c.room === "web")
    return [
      "Xác định phạm vi giao diện trước khi lập trình",
      "Ưu tiên thiết kế, chưa triển khai website thật",
    ];
  if (c.mode === "affiliate")
    return [
      "So sánh nguồn để chọn sản phẩm tiếp thị, không nhập hàng",
      "Kiểm tra độ phù hợp của sản phẩm trước khi làm nội dung",
    ];
  if (scope === "strategy")
    return [
      "Sản phẩm đã có nên chỉ lập chiến lược",
      "Không tìm nguồn khi đã có sản phẩm",
    ];
  if (scope === "report")
    return [
      "Dùng dữ liệu chiến dịch để đánh giá hiệu quả",
      "Kiểm tra số liệu đã có trước khi kết luận",
    ];
  if (scope.includes("content") && !scope.includes("source"))
    return [
      "Tập trung vào nội dung cần duyệt trước khi đăng",
      "Ưu tiên bản nháp theo yêu cầu bán hàng",
    ];
  return [
    "Tập trung vào sản phẩm và điều kiện lựa chọn",
    "Đối chiếu nguồn với vốn và chi phí trước khi bán",
  ];
}
export function proposal(source: Source, raw: unknown, semantic = false) {
  const c = inspect(source);
  const answer = z
    .strictObject({
      room: z.enum(["web", "business"]),
      mode: z.enum(["affiliate", "retail", "website", "unknown"]),
      steps: z.string().max(120),
      reason: semantic ? z.enum(Object.keys(risks)) : z.enum(explanations(c)),
    })
    .parse(raw);
  if (
    answer.room !== c.room ||
    answer.mode !== c.mode ||
    !c.options.includes(answer.steps)
  )
    throw Error("incomplete");
  const kinds = answer.steps.split(",") as Kind[];
  const steps = kinds.map((kind, i) => ({
    kind,
    staff: profile(kind).id,
    previous: kinds[i - 1] ?? null,
    tool: "internal",
    condition: capability(kind, c.mode).completion,
    approval: true,
  }));
  return {
    room: c.room,
    mode: c.mode,
    product: c.product,
    customer: c.customer,
    channel: c.channel,
    deadline: c.deadline,
    budget: c.budget,
    success: c.success,
    limits: c.limits,
    missing: c.missing,
    questions: c.missing
      .filter((m) => m === "Tiêu chí thành công")
      .map(
        () =>
          "Nếu chưa nêu trong yêu cầu, bạn sẽ nghiệm thu theo tiêu chí nào?",
      ),
    assumptions: [
      "Chỉ chuẩn bị bản nháp, cần kiểm chứng dữ liệu trước khi sử dụng",
      ...(c.room === "web"
        ? ["Chưa hỗ trợ tự lập trình, triển khai hoặc bàn giao website thật"]
        : []),
      ...(c.mode === "retail"
        ? ["Cần xác minh vốn, nguồn hàng, tồn kho và chi phí"]
        : []),
    ],
    method: semantic ? "semantic" : "guided",
    reason: semantic
      ? risks[answer.reason as keyof typeof risks]
      : answer.reason,
    steps,
  };
}
export type Proposal = ReturnType<typeof proposal>;
export const provider = {
  id: "ollama",
  context: 2048,
  output: 240,
  timeout: 45000,
  host: "http://127.0.0.1:11434/api/",
};
export interface PlanningAdapter {
  (
    source: Source,
    model: string,
    signal?: AbortSignal,
  ): Promise<{
    plan: Proposal;
    usage: Record<string, number | string | null>;
    provider: string;
  }>;
}
const count = z.number().int().nonnegative().nullish();
export function adapter(send = fetch, semantic = false): PlanningAdapter {
  return async (source, model, signal) => {
    const c = inspect(source);
    if (
      !model ||
      model.length > 100 ||
      !localModel({ NODE_ENV: process.env.NODE_ENV, OLLAMA_MODEL: model })
    )
      throw Error("absent");
    const abort = AbortSignal.any([
      AbortSignal.timeout(provider.timeout),
      ...(signal ? [signal] : []),
    ]);
    const post = async (path: string, body: object) => {
      const res = await send(provider.host + path, {
        method: "POST",
        redirect: "error",
        cache: "no-store",
        signal: abort,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, ...body }),
      });
      if (res.status === 404) throw Error("absent");
      if (!res.ok) throw Error("offline");
      return boundedResponse(res, path === "show" ? 131072 : 32768);
    };
    const start = Date.now();
    const info = await post("show", {});
    if (
      !info.details?.family ||
      info.remote_host ||
      info.remote_model ||
      info.capabilities?.includes("cloud")
    )
      throw Error("absent");
    const format = {
      type: "object",
      additionalProperties: false,
      required: ["room", "mode", "steps", "reason"],
      properties: {
        room: { type: "string", enum: ["business", "web"] },
        mode: {
          type: "string",
          enum: ["affiliate", "retail", "website", "unknown"],
        },
        steps: { type: "string", enum: c.options },
        reason: { type: "string", enum: explanations(c) },
      },
    };
    const prompt = JSON.stringify({
      goal: c.terms.join(" "),
      hasBudget: !!c.budget,
      hasDeadline: !!c.deadline,
      mode: source.mode ?? null,
      roomHint: c.room,
      modeHint: c.mode,
      allowedSteps: c.options.slice(0, 4),
    });
    // Never expose the validator's accepted chains or classifications to the semantic model.
    const instructions = {
      declaredMode: source.mode ?? null,
      hasBudget: !!c.budget,
      hasDeadline: !!c.deadline,
      goal: c.terms.join(" "),
    };
    const schema = semantic
      ? {
          type: "object",
          additionalProperties: false,
          required: ["outcome", "mode", "reason"],
          properties: {
            outcome: { type: "string", enum: Object.keys(outcomes) },
            mode: format.properties.mode,
            reason: { type: "string", enum: Object.keys(risks) },
          },
        }
      : format;
    const startUsage = (raw: unknown) => {
      const n = (key: string) => {
        const x = count.safeParse(
          (raw as Record<string, unknown> | null)?.[key],
        );
        return x.success ? (x.data ?? null) : null;
      };
      return {
        model,
        tokensIn: n("prompt_eval_count"),
        tokensOut: n("eval_count"),
        loadNs: n("load_duration"),
        inferenceNs: n("eval_duration"),
        totalNs: n("total_duration"),
        elapsedMs: Date.now() - start,
        actualCost: null,
        estimatedCost: null,
      };
    };
    const raw = await post("generate", {
      prompt: semantic ? JSON.stringify(instructions) : prompt,
      format: schema,
      stream: false,
      system: semantic
        ? "Phân loại yêu cầu tiếng Việt. Chọn một đầu ra cuối cùng (outcome) sát mục tiêu nhất. mode: affiliate nếu tiếp thị liên kết, retail nếu tự kinh doanh, website nếu làm web, unknown khi không xác định. Chọn một rủi ro liên quan nhất (reason). Marketing khác viết bài. Commission = hoa hồng, inventory = tồn kho, timing = lịch, delivery = bàn giao, usability = giao diện, evidence = chứng cứ, audience = khách hàng. Không thêm việc người dùng không cần. Chỉ trả JSON."
        : "You plan Vietnamese business goals. Use the exact roomHint for room, modeHint for mode. Select the most relevant steps and a reason. For an existing product skip sourcing. Design a service website without real deployment. Affiliate means no inventory. Return only JSON.",
      options: {
        num_ctx: provider.context,
        num_predict: provider.output,
        temperature: 0,
        num_thread: 2,
      },
    });
    const usage = startUsage(raw);
    let candidate: Record<string, string> | undefined;
    try {
      const out = z
        .object({
          done: z.literal(true),
          done_reason: z.literal("stop").optional(),
          response: z.string(),
        })
        .parse(raw);
      abort.throwIfAborted();
      let decoded = JSON.parse(out.response);
      let additions: Kind[] = [];
      if (semantic) {
        const pick = z
          .strictObject({
            outcome: z.enum(Object.keys(outcomes)),
            mode: z.enum(["website", "unknown", "affiliate", "retail"]),
            reason: z.enum(Object.keys(risks)),
          })
          .parse(decoded);
        candidate = pick;
        const selected = outcomes[pick.outcome as keyof typeof outcomes];
        const complete = completeSteps(selected, c.options);
        additions = complete.filter((k) => k !== selected);
        decoded = {
          room: profile(selected).room,
          mode: pick.mode,
          steps: complete.join(","),
          reason: pick.reason,
        };
      }
      const plan = proposal(source, decoded, semantic);
      if (additions.length)
        plan.assumptions.push(
          "Bước phụ thuộc do hệ thống bổ sung: " +
            additions.map((k) => profile(k).deliverable).join(", "),
        );
      if (semantic && candidate) {
        const reasons: Record<string, Kind[]> = {
          commission: ["source", "analysis", "sales"],
          inventory: ["source", "analysis", "sales"],
          timing: ["calendar", "content"],
          delivery: ["handoff", "test", "code"],
          usability: ["design"],
          audience: ["strategy", "market", "content", "sales"],
          evidence: ["report", "analysis", "market"],
        };
        if (
          !plan.steps.some((s) =>
            reasons[candidate!.reason].includes(s.kind),
          ) ||
          (candidate.reason === "inventory" && plan.mode === "affiliate") ||
          (candidate.reason === "commission" && plan.mode !== "affiliate")
        )
          throw Error("incomplete");
      }
      if (semantic)
        plan.assumptions.push(
          "AI chọn đầu ra và rủi ro, hệ thống diễn giải theo danh mục. Cần kiểm tra mức phù hợp.",
        );
      return { provider: send === fetch ? "ollama" : "fixture", plan, usage };
    } catch (e) {
      throw Object.assign(
        new Error(
          e instanceof Error && e.message === "incomplete"
            ? "incomplete"
            : "invalid",
        ),
        { usage, candidate },
      );
    }
  };
}
