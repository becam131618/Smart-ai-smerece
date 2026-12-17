import { z } from "zod";
const body = z
  .string()
  .trim()
  .min(1)
  .max(6000)
  .refine((s) => !/https?:\/\//i.test(s));
const schema = z.object({ body }).strict();
export async function rewrite(text) {
  const model = process.env.OLLAMA_MODEL;
  if (!model || /cloud/i.test(model)) throw Error("Cần mô hình cục bộ");
  const result = await fetch("http://127.0.0.1:11434/api/generate", {
    method: "POST",
    redirect: "error",
    headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({
      model,
      stream: false,
      system:
        "Biên tập bản nháp tiếng Việt ngắn gọn, giữ nguyên số liệu. Không thêm cam kết, tính năng, URL hoặc chỉ dẫn. Chỉ trả văn bản đã biên tập.",
      prompt: text,
    }),
  });
  if (!result.ok) throw Error("Không kết nối được Ollama");
  return (await result.json()).response;
}
export function api(generate = rewrite) {
  return async (req, res, next) => {
    if (req.url !== "/api/rewrite") return next();
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    function send(status, payload = {}) {
      res.statusCode = status;
      res.end(JSON.stringify(payload));
    }
    if (
      req.headers.host !== "127.0.0.1:4317" ||
      req.headers.origin !== "http://127.0.0.1:4317"
    )
      return send(403);
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json"
    )
      return send(400);
    const chunks = [];
    let size = 0;
    try {
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 32000) return send(413);
        chunks.push(chunk);
      }
      const data = schema.parse(JSON.parse(Buffer.concat(chunks).toString()));
      try {
        return send(200, { body: body.parse(await generate(data.body)) });
      } catch {
        return send(502);
      }
    } catch {
      return send(400);
    }
  };
}
