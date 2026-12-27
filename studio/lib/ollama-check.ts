import { localModel } from "./drafting.ts";

export const messages = {
  missing: "Chưa cấu hình OLLAMA_MODEL trên máy chủ Studio.",
  invalid: "Cần cấu hình tên mô hình cục bộ hợp lệ.",
  offline: "Không kết nối được Ollama. Kiểm tra dịch vụ trên máy chủ Studio và cổng 11434.",
  absent: "Không tìm thấy mô hình. Kiểm tra tên và phiên bản bằng ollama list trên máy chủ.",
  remote: "Đây là mô hình từ xa. Hãy chọn mô hình chạy cục bộ.",
  timeout: "Đã hết thời gian chờ. Kiểm tra tài nguyên máy chủ rồi thử lại.",
  failed: "Ollama chưa trả về kết quả hợp lệ. Kiểm tra nhật ký dịch vụ và mô hình.",
  ready: "Ollama đã tạo phản hồi thử thành công.",
  denied: "Cần đăng nhập với quyền quản lý để kiểm tra.",
};

export async function checkOllama(env = process.env, send = fetch): Promise<keyof typeof messages> {
  const model = localModel(env);
  if (!model) return env.OLLAMA_MODEL ? "invalid" : "missing";
  const post = (path: string, data: object, ms: number) =>
    send("http://127.0.0.1:11434/api/" + path, {
      method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(ms),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, ...data }),
    });
  try {
    const info = await post("show", {}, 5000);
    if (info.status === 404) return "absent";
    if (!info.ok) return "failed";
    const details = await info.json();
    if (details?.remote_model || details?.remote_host) return "remote";
    if (!details?.details?.family) return "failed";
    const response = await post("generate", {
      prompt: "Trả lời bằng một từ tiếng Việt xác nhận kết nối.",
      stream: false, think: false, options: { temperature: 0, num_predict: 16 },
    }, 45000);
    if (!response.ok) return "failed";
    const result = await response.json();
    return result?.done === true && typeof result.response === "string" && result.response.trim()
      ? "ready" : "failed";
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return "timeout";
    return error instanceof TypeError ? "offline" : "failed";
  }
}
