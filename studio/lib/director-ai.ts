import { z } from "zod";
import { briefs } from "./coordination.ts";
import { roomKeys } from "./rooms.ts";
import { stages } from "./catalog.ts";

export async function directorDraft(stage: number, room: string, signals: string[], model: string, send = fetch) {
  if (!roomKeys(stage).includes(room) || !model || /cloud/i.test(model)) throw Error();
  const response = await send("http://127.0.0.1:11434/api/generate", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(45000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model, stream: false, format: "json", options: { temperature: 0.2, num_predict: 450 },
      system: "Viết chỉ dẫn giao việc tiếng Việt cho phòng được chọn. Nêu việc cần làm và kết quả cần nộp. Không tự duyệt, không bịa dữ liệu, không thêm liên kết. Trả JSON với trường instruction dài tối đa 500 ký tự.",
      prompt: JSON.stringify({ stage: stages[stage], objective: briefs[room], signals }),
    }),
  });
  if (!response.ok) throw Error();
  const result = await response.json();
  if (result.done !== true || result.done_reason === "length") throw Error();
  return z.string().trim().min(1).max(500).refine(s => !/https?:|www\./i.test(s))
    .parse(JSON.parse(result.response).instruction);
}
