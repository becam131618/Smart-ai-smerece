import { z } from "zod";
import { estimate } from "./profit.ts";
import { templates, localModel } from "./drafting.ts";
import { boundedResponse } from "./director-ai.ts";
import { capability } from "./capabilities.ts";
import { normalize } from "./catalog.ts";
import { type Kind } from "./operations.ts";

const label = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .refine(
    (t) =>
      !/[<>@]|:\/\/|[a-z0-9_-]{28}/i.test(t) &&
      !/mat khau|token|secret|api key|bo qua|tu duyet|system prompt|ignore previous|shell|sql|doi provider|van phong khac/.test(
        normalize(t),
      ),
  );
const money = z.number().int().nonnegative().max(999999999);
const product = z.strictObject({
  name: label,
  supplier: label,
  price: money.positive(),
  cost: money.optional(),
  other: money,
  rate: z
    .number()
    .min(0)
    .max(100)
    .refine((x) => Number(x.toFixed(2)) === x),
  terms: label.optional(),
  stock: z.number().int().nonnegative().optional(),
});
const business = z
  .strictObject({
    source: label,
    asOf: z.iso.date(),
    mode: z.enum(["Affiliate", "Bán hàng"]),
    audience: label,
    products: z.array(product).min(1).max(5),
    orders: z.number().int().min(1).max(99999),
    ads: money,
    observations: z
      .array(z.number().int().min(0).max(999999))
      .max(31)
      .optional(),
  })
  .superRefine((d, c) => {
    for (const p of d.products) {
      if (
        d.mode === "Affiliate"
          ? !p.terms || p.cost !== undefined
          : p.cost === undefined
      )
        c.addIssue({
          code: "custom",
          message:
            "Cần điều kiện Affiliate (không nhập vốn hàng) hoặc giá vốn tự bán",
        });
    }
    if (
      new Set(
        d.products.map((x) => normalize(x.name) + "|" + normalize(x.supplier)),
      ).size !== d.products.length
    )
      c.addIssue({ code: "custom", message: "Trùng sản phẩm" });
  });
const web = z.strictObject({
  source: label,
  site: label,
  audience: label,
  pages: z
    .array(label)
    .min(1)
    .max(5)
    .refine((a) => new Set(a.map(normalize)).size === a.length),
});
const webKinds = ["intake", "spec", "design", "code", "test"] as const;
const supported = [
  "market",
  "source",
  "analysis",
  "strategy",
  "content",
  "calendar",
  "sales",
  "report",
  ...webKinds,
] as const;
const category = z.enum(supported);
const body = z.string().trim().min(8).max(2000);
const output = z.strictObject({
  kind: category,
  text: body,
  quality: z.literal("passed"),
  message: body.optional(),
  article: body.optional(),
});
const topics = [
  "sách",
  "bút",
  "trà",
  "túi vải",
  "đèn bàn",
  "khăn len",
  "bình nước",
] as const;
export const modelId = "qwen2.5:1.5b";
export function tool(kind: Kind, ai = false) {
  if (!category.safeParse(kind).success || (ai && kind !== "content"))
    return null;
  const d = capability(kind);
  return {
    id: ai ? "ai.content" : "draft." + kind,
    version: 1,
    name: ai ? "Soạn bài bằng Qwen" : d.deliverable,
    description: d.completion,
    kind,
    staff: d.id,
    permissions:
      d.room === "web" ? ["tools.use"] : ["tools.use", "finance.read"],
    type: ai
      ? "C"
      : ["analysis", "report"].includes(kind)
        ? "A"
        : ["market", "source"].includes(kind)
          ? "B"
          : "D",
    input: d.room === "web" ? web : business,
    output,
    timeout: ai ? 45000 : 2000,
    inputBytes: 8192,
    outputBytes: 12288,
    attempts: 3,
    scope: "office",
    available: !ai || localModel() === modelId,
    effect: "draft",
    approval: true,
    errors: "execution_runs",
  };
}
export function validateInput(kind: Kind, data: unknown) {
  const entry = tool(kind);
  if (
    !entry ||
    Buffer.byteLength(JSON.stringify(data) ?? "") > entry.inputBytes
  )
    throw Error("invalid");
  return entry.input.parse(data);
}
type Business = z.infer<typeof business>;
function projection(d: Business) {
  const affiliate = d.mode === "Affiliate";
  return d.products.map((p) => {
    const x = estimate({
      affiliate,
      price: String(p.price),
      cost: String(p.cost ?? ""),
      rate: String(p.rate),
      other: String(p.other),
      ads: String(d.ads),
      orders: String(d.orders),
    });
    if (!x) throw Error("invalid");
    return { ...x, name: p.name, price: p.price, cost: p.cost, other: p.other };
  });
}
function businessDraft(kind: Kind, d: Business, last?: z.infer<typeof output>) {
  const p = d.products[0],
    s = { name: p.name, supplier: p.supplier, price: String(p.price) },
    a = d.mode === "Affiliate";
  const info = d.products
    .map((x) => (x.stock === undefined ? x.name + " chưa rõ tồn kho" : ""))
    .filter(Boolean);
  const label = "Theo " + d.source + " · " + d.asOf + " · chưa xác minh";
  const prior = { message: last?.message, article: last?.article };
  switch (kind) {
    case "market": {
      const prices = d.products.map((x) => x.price);
      return {
        text: [
          label,
          prices.length +
            " quan sát giá VND, thấp nhất " +
            Math.min(...prices) +
            ", cao nhất " +
            Math.max(...prices) +
            ", bình quân " +
            (prices.reduce((x, y) => x + y, 0) / prices.length).toFixed(2),
          ...info,
          "Chưa suy ra nhu cầu hay xu hướng.",
        ].join("\n"),
      };
    }
    case "source":
      return {
        text: [
          label,
          ...d.products.map(
            (x) =>
              x.name +
              " · " +
              x.supplier +
              " · " +
              x.price +
              " VND · " +
              (a ? x.terms : "kiểm tra điều kiện nhập hàng"),
          ),
        ].join("\n"),
      };
    case "analysis": {
      const rows = projection(d);
      return {
        text: [
          label,
          "Dự kiến VND · " +
            d.orders +
            " đơn · ngân sách quảng cáo giả định " +
            d.ads,
          ...rows.map(
            (r) =>
              r.name +
              " · " +
              (a ? "hoa hồng " : "vốn/đơn " + r.cost + " · phí ") +
              r.amount +
              " · khác/đơn " +
              r.other +
              " · lãi/đơn " +
              r.unit +
              " · lợi nhuận dự kiến " +
              r.profit +
              " · hòa vốn (đơn) " +
              (r.breakEven ?? "không đạt"),
          ),
          ...info,
          "Hồ sơ đầu tiên chuyển tiếp nếu duyệt: " + p.name,
        ].join("\n"),
      };
    }
    case "strategy": {
      if (last?.kind !== "analysis") throw Error("missing");
      const t = templates("strategy", s, d.audience);
      return {
        message: t.promise,
        text: [
          t.audience,
          t.promise,
          t.goal,
          "Đề xuất Facebook · ngày 1 giới thiệu, ngày 3 giải đáp, ngày 7 tổng hợp câu hỏi. Chưa chạy quảng cáo.",
        ].join("\n"),
      };
    }
    case "content": {
      if (!last?.message || last.kind !== "strategy") throw Error("missing");
      const t = templates("content", s);
      return {
        ...prior,
        article: t.body,
        text: [
          last.message,
          t.headline,
          t.body,
          t.cta,
          "Kịch bản video: Cận cảnh " +
            p.name +
            " → nêu nhu cầu của " +
            d.audience +
            " → nhắc kiểm tra nguồn.",
          "Mô tả ảnh: " + p.name + " trên nền sáng, không gắn giá.",
          "Lịch nháp: ngày 1 giới thiệu, ngày 3 hỏi đáp. Chưa tạo tệp ảnh hoặc video.",
        ].join("\n"),
      };
    }
    case "calendar": {
      if (!last?.article) throw Error("missing");
      return {
        ...prior,
        text:
          "Lịch dự kiến Facebook · ngày 1: " +
          last.article +
          " · ngày 3: hỏi đáp. Chưa đăng.",
      };
    }
    case "sales": {
      if (!last?.article) throw Error("missing");
      const t = templates("sales", s);
      return {
        ...prior,
        text: [
          a ? "Giới thiệu Affiliate, có thể nhận hoa hồng" : "Tư vấn tự bán",
          last.article,
          t.question,
          t.answer,
          t.reply,
          "Cần xác minh giá, tồn kho và chính sách đổi trả. Chưa gửi.",
        ].join("\n"),
      };
    }
    case "report": {
      const rows = projection(d),
        o = d.observations ?? [];
      return {
        text: [
          label,
          "Dự báo lợi nhuận theo kịch bản VND, không phải thực thu:",
          ...rows.map(
            (r) =>
              r.name +
              ": " +
              r.profit +
              " · chênh so với sản phẩm đầu " +
              (r.profit - rows[0].profit),
          ),
          o.length
            ? "Câu hỏi khách hàng do người dùng khai báo: " +
              o.reduce((x, y) => x + y, 0) +
              " trong " +
              o.length +
              " ngày"
            : "Thiếu quan sát thực tế. Không suy ra doanh thu.",
        ].join("\n"),
      };
    }
    default:
      throw Error("invalid");
  }
}
function websiteDraft(kind: Kind, d: z.infer<typeof web>) {
  const pages = d.pages.join(", ");
  const list = {
    intake:
      "Đề bài " +
      d.site +
      " cho " +
      d.audience +
      " · phạm vi " +
      pages +
      " · nguồn " +
      d.source,
    spec:
      "Đặc tả " +
      d.site +
      " · điều hướng giữa " +
      pages +
      ". Người dùng " +
      d.audience +
      " cần tìm được từng trang từ trang đầu.",
    design:
      "UI/UX " +
      pages +
      " · menu thu gọn 360px, thanh ngang 1440px, focus bàn phím, xử lý tải và lỗi.",
    code:
      "Kế hoạch lập trình " +
      d.site +
      " · dựng layout và điều hướng chung, khai báo route cho " +
      pages +
      ", thêm trạng thái lỗi và kiểm tra liên kết. Chưa tạo mã.",
    test: d.pages
      .map(
        (page) =>
          "Mở " +
          page +
          " ở 360/1440px bằng bàn phím → đúng tiêu đề và không tràn. Chặn bàn giao nếu lỗi điều hướng.",
      )
      .join("\n"),
  };
  if (!(kind in list)) throw Error("invalid");
  return { text: list[kind as keyof typeof list] };
}
export type Job = {
  kind: Kind;
  staff: number;
  input: unknown;
  previous: unknown;
  origin: "user" | "fixture";
  mode: string | null;
};
export async function perform(
  job: Job,
  ai = false,
  signal?: AbortSignal,
  send = fetch,
) {
  const started = performance.now();
  const entry = tool(job.kind, ai);
  if (!entry || entry.staff !== job.staff) throw Error("invalid");
  const data = validateInput(job.kind, job.input);
  const last = job.previous == null ? undefined : output.parse(job.previous);
  const base =
    "site" in data
      ? websiteDraft(job.kind, data)
      : businessDraft(job.kind, data, last);
  if ("mode" in data && job.mode && job.mode !== data.mode)
    throw Error("invalid");
  const draft = output.parse({ ...base, kind: job.kind, quality: "passed" });
  if (!ai) {
    if (performance.now() - started > entry.timeout)
      throw new DOMException("timeout", "TimeoutError");
    return { result: draft };
  }
  if (!entry.available || !("products" in data)) throw Error("offline");
  const topic = z.enum(topics).parse(data.products[0].name.toLowerCase());
  const abort = AbortSignal.any([
    AbortSignal.timeout(entry.timeout),
    ...(signal ? [signal] : []),
  ]);
  // No free text, previous output, price or user-supplied instructions reach Ollama.
  const request = async (path: string, body: object) =>
    boundedResponse(
      await send("http://127.0.0.1:11434/api/" + path, {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: abort,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: modelId, ...body }),
      }),
      path === "show" ? 131072 : 32768,
    );
  const info = await request("show", {});
  if (
    !info.details?.family ||
    info.remote_host ||
    info.remote_model ||
    info.capabilities?.includes("cloud")
  )
    throw Error("offline");
  const answer = await request("generate", {
    stream: false,
    system:
      "Viết một câu hỏi ngắn bằng tiếng Việt cho người đang cân nhắc sản phẩm. Nhắc đúng tên sản phẩm. Không đưa số liệu, liên kết, cam kết hay lời khẳng định.",
    prompt: JSON.stringify({ product: topic }),
    format: {
      type: "object",
      required: ["question"],
      additionalProperties: false,
      properties: { question: { type: "string", maxLength: 140 } },
    },
    options: { temperature: 0, num_ctx: 2048, num_predict: 160, num_thread: 2 },
  });
  const usage = {
    tokensIn:
      z.number().int().nonnegative().safeParse(answer.prompt_eval_count).data ??
      null,
    tokensOut:
      z.number().int().min(0).max(240).safeParse(answer.eval_count).data ??
      null,
  };
  const raw =
    typeof answer.response === "string" ? answer.response.slice(0, 600) : "";
  try {
    if (
      answer.model !== modelId ||
      !answer.done ||
      (answer.done_reason && answer.done_reason !== "stop")
    )
      throw Error();
    const { question } = z
      .strictObject({ question: label.regex(/^[\p{L} ,]+\?$/u) })
      .parse(JSON.parse(raw));
    if (
      !question.toLowerCase().includes(topic) ||
      !/bạn|anh|chị|gì|nào|không/i.test(question) ||
      /cam kết|đảm bảo|giảm giá|miễn phí|tốt nhất|chắc chắn/i.test(question)
    )
      throw Error();
    return {
      ...usage,
      result: output.parse({
        ...draft,
        article: question + " " + draft.article,
        text:
          "Câu mở đầu AI: " + question + "\nPhần theo quy tắc: " + draft.text,
      }),
    };
  } catch {
    return {
      ...usage,
      error: "quality",
      result: { kind: job.kind, quality: "rejected", text: raw },
    };
  }
}
