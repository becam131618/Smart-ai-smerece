import { useState, useEffect, useRef } from "react";
import type { Team, Task } from "./model";
import { teamPrompt, validTeamText, askTeam } from "./teamPrompt";
let pairing = "";
export function TeamAssistant({
  team,
  task,
  tasks,
  apply,
}: {
  team: Team;
  task: Task;
  tasks: Task[];
  apply: (text: string) => void;
}) {
  const [open, toggle] = useState(false);
  const [request, write] = useState("");
  const [answer, set] = useState("");
  const [token, enter] = useState(pairing);
  const [message, tell] = useState("");
  const [busy, run] = useState(false);
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => () => ctrl.current?.abort(), []);
  const mobile =
    location.protocol === "https:" && location.hostname.endsWith(".ts.net");
  const local = mobile || location.origin === "http://127.0.0.1:4317";
  const body = teamPrompt(team, task, tasks, request);
  const valid = validTeamText(body);
  async function ask() {
    const c = new AbortController();
    ctrl.current = c;
    run(true);
    tell("");
    try {
      const text = await askTeam(body, token, c.signal);
      if (mobile) pairing = token;
      set(text);
    } catch (e) {
      tell(e instanceof Error ? e.message : "Chưa có kết quả.");
    } finally {
      run(false);
    }
  }
  return (
    <div className="my-3 rounded-xl bg-teal-500/10 p-3">
      <button
        className="accent w-full"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        {open ? "Thu gọn trợ lý" : "Giao việc cho trợ lý AI"}
      </button>
      {open && (
        <div className="space-y-3">
          <small>
            {local
              ? "Ollama trên laptop · Chỉ gửi khi bạn bấm chạy."
              : "Bản web · Chuyển yêu cầu thủ công. Ollama chỉ có trên bản máy chủ riêng."}{" "}
            Kiểm tra thông tin riêng trong yêu cầu và kết quả đã duyệt.
          </small>
          <label>
            Yêu cầu cho bước này
            <input
              maxLength={400}
              disabled={busy}
              value={request}
              placeholder="Ví dụ: tập trung vào sinh viên"
              onChange={(e) => {
                write(e.target.value);
                set("");
                tell("");
              }}
            />
          </label>
          <label>
            Nội dung gửi cho AI
            <textarea
              readOnly
              rows={5}
              value={body}
              onFocus={(e) => e.target.select()}
            />
          </label>
          {!valid ? (
            <p role="alert">Bỏ URL và giới hạn yêu cầu trong 6.000 ký tự.</p>
          ) : (
            <>
              {local && (
                <>
                  {mobile && (
                    <label>
                      Mã ghép nối trên laptop
                      <input
                        autoComplete="off"
                        type="password"
                        disabled={busy}
                        value={token}
                        onChange={(e) => enter(e.target.value.trim())}
                      />
                    </label>
                  )}
                  <button
                    className="primary w-full"
                    disabled={busy || (mobile && !token)}
                    onClick={ask}
                  >
                    {busy ? "Đang xử lý…" : "Chạy với Ollama"}
                  </button>
                </>
              )}
              <button
                className="accent w-full"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(body);
                    tell("Đã sao chép. Dán yêu cầu vào ứng dụng AI bạn dùng.");
                  } catch {
                    tell("Chọn văn bản ở trên và sao chép thủ công.");
                  }
                }}
              >
                Sao chép yêu cầu
              </button>
            </>
          )}
          {message && <p role="status">{message}</p>}
          <label>
            Đề xuất để xem lại
            <textarea
              rows={5}
              disabled={busy}
              placeholder="Dán hoặc chỉnh sửa kết quả tại đây"
              value={answer}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <small>
            Kiểm tra số liệu. Thao tác này thay kết quả bước hiện tại, giữ trạng
            thái chờ duyệt. Bản nháp và lịch đăng giữ nguyên.
          </small>
          {answer && !validTeamText(answer) && (
            <p role="alert">Nhập tối đa 6.000 ký tự, không chứa URL.</p>
          )}
          <button
            className="primary w-full"
            disabled={
              busy ||
              !validTeamText(answer) ||
              answer.trim() === task.result.trim()
            }
            onClick={() => {
              apply(answer);
              toggle(false);
              set("");
            }}
          >
            Lưu kết quả chờ duyệt
          </button>
        </div>
      )}
    </div>
  );
}
