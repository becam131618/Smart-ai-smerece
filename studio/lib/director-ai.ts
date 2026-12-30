import { lanes, profile, type Lane } from "./operations.ts";
import { localModel } from "./drafting.ts";
import { z } from "zod";
import { briefs } from "./coordination.ts";
import { roomKeys } from "./rooms.ts";
import { stages } from "./catalog.ts";

export async function directorDraft(
  stage: number,
  room: string,
  signals: string[],
  model: string,
  send = fetch,
) {
  if (!roomKeys(stage).includes(room) || !model || /cloud/i.test(model))
    throw Error();
  const response = await send("http://127.0.0.1:11434/api/generate", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(45000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      format: "json",
      options: { temperature: 0.2, num_predict: 450 },
      system:
        "Viết chỉ dẫn giao việc tiếng Việt cho phòng được chọn. Nêu việc cần làm và kết quả cần nộp. Không tự duyệt, không bịa dữ liệu, không thêm liên kết. Trả JSON với trường instruction dài tối đa 500 ký tự.",
      prompt: JSON.stringify({
        stage: stages[stage],
        objective: briefs[room],
        signals,
      }),
    }),
  });
  if (!response.ok) throw Error();
  const result = await boundedResponse(response);
  if (result.done !== true || result.done_reason === "length") throw Error();
  return z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine((s) => !/https?:|www\./i.test(s))
    .parse(JSON.parse(result.response).instruction);
}

// The model can only propose a draft for the predefined steps.
// No request text, result bodies, office data or arbitrary URLs cross this boundary.

export async function boundedResponse(response: Response, limit=32768) {
  if (!response.ok || !response.body) throw Error("connection");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0,
    text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) throw Error("size");
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    await reader.cancel();
  }
}

const candidate = z.strictObject({
  kind: z.string(),
  staff: z.number().int(),
  previous: z.string().nullable(),
  tool: z.literal("internal"),
  instruction: z.string().trim().min(1).max(500),
});
export function validateSteps(room: Lane, raw: unknown) {
  const list = z.array(candidate).length(8).parse(raw);
  return list.map((step, i) => {
    const sequence = lanes[room];
    const expected = profile(sequence[i]);
    if (
      step.kind !== sequence[i] ||
      step.staff !== expected.id ||
      step.previous !== (sequence[i - 1] ?? null)
    )
      throw Error("scope");
    return step;
  });
}

export async function proposeSteps(input: unknown, send = fetch) {
  const { room, model } = z
    .strictObject({
      room: z.enum(["business", "web"]),
      remaining: z.number().int().positive(),
      model: z
        .string()
        .max(100)
        .refine(
          (v) =>
            localModel({ NODE_ENV: process.env.NODE_ENV, OLLAMA_MODEL: v }) ===
              v && !!v,
        ),
    })
    .parse(input);
  const outline = lanes[room].map((kind, i) => ({
    kind,
    staff: profile(kind).id,
    previous: lanes[room][i - 1] ?? null,
    tool: "internal",
    instruction: profile(kind).deliverable,
  }));
  const response = await send("http://127.0.0.1:11434/api/generate", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(45000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      format: "json",
      options: { num_predict: 2048 },
      system:
        "Trả JSON {steps:[...]}. Chỉ diễn giải instruction bằng tiếng Việt, tối đa 500 ký tự. Giữ nguyên thứ tự và các trường khác.",
      prompt: JSON.stringify({ steps: outline }),
    }),
  });
  const usage = z.number().int().nonnegative().optional();
  const result = z
    .object({
      done: z.literal(true),
      done_reason: z.literal("stop").optional(),
      response: z.string(),
      prompt_eval_count: usage,
      eval_count: usage,
    })
    .parse(await boundedResponse(response));
  const { steps } = z
    .strictObject({ steps: z.unknown() })
    .parse(JSON.parse(result.response));
  return {
    provider: send === fetch ? "ollama" : "fixture",
    model,
    steps: validateSteps(room, steps),
    tokensIn: result.prompt_eval_count ?? null,
    tokensOut: result.eval_count ?? null,
    cost: null,
  };
}
