import { randomUUID } from "node:crypto";
import { planningAction } from "@/lib/planning-actions";
import { localModel } from "@/lib/drafting";
import { capability } from "@/lib/capabilities";
import { inspect, notices } from "@/lib/planner";
import { staff } from "@/lib/catalog";
import type { Objective } from "@/lib/operations";
import { PlanSubmit } from "./plan-submit";

export function AIProposal({ g, scope }: { g: Objective; scope: string }) {
  const model = localModel(),
    run = g.runs?.[0],
    p = run?.result;
  const running = run?.status === "running" && !run.expired;
  let warning = "";
  if (g.state === "plan" && g.plan_version === 1) {
    try {
      inspect({ ...g, deadline: g.deadline?.toISOString() });
    } catch (e) {
      warning =
        e instanceof Error && Object.hasOwn(notices, e.message)
          ? notices[e.message as keyof typeof notices]
          : "Tối đa 800 ký tự cho phân tích AI.";
    }
  }
  const fields = (ticket: string) => (
    <>
      <input type="hidden" name="ticket" value={ticket} />
      <input type="hidden" name="goal" value={g.id} />
      <input type="hidden" name="scope" value={scope} />
      <input type="hidden" name="version" value={g.version} />
    </>
  );
  return (
    <section className="panel stack">
      <h3>Đề xuất từ Ollama</h3>
      <small>
        {model
          ? "Model cấu hình · " + model + " · Kiểm tra kết nối khi gửi"
          : "Chưa cấu hình OLLAMA_MODEL"}
      </small>
      {warning && <p role="alert">{warning}</p>}
      {g.state === "plan" && g.plan_version === 1 && !running && (
        <details>
          <summary>Làm rõ mục tiêu hiện tại</summary>
          <form action={planningAction} className="stack">
            {fields(randomUUID())}
            <label>
              Yêu cầu sau khi làm rõ (giữ các giới hạn đã xác nhận)
              <textarea
                name="request"
                required
                maxLength={800}
                defaultValue={g.request}
              />
            </label>
            <small>
              Lưu phiên bản mới sẽ hủy đề xuất cũ và giữ số lượt đã dùng.
            </small>
            <button name="planning" value="clarify">
              Lưu câu trả lời
            </button>
          </form>
        </details>
      )}
      {run && !p && run.usage && (
        <small>
          Token vào / ra · {run.usage.tokensIn ?? "—"} /{" "}
          {run.usage.tokensOut ?? "—"}
        </small>
      )}
      {run && (
        <p>
          Lượt {g.runs.length}/3 · {run.model} ·{" "}
          {running
            ? "Đang phân tích"
            : run.error_code
              ? notices[run.error_code]
              : run.expired
                ? "Hết thời gian"
                : run.status === "applied"
                  ? "Đã chọn"
                  : run.expected !== g.version
                    ? "Phiên bản cũ"
                    : "Đã nhận đề xuất"}{" "}
          · {run.ms ?? "—"} ms
        </p>
      )}
      {p &&
        (run.status === "applied" ||
          (run.status === "proposed" && run.expected === g.version)) && (
          <>
            <strong>
              AI cục bộ ·{" "}
              {p.method === "semantic"
                ? "Phân tích không gợi ý"
                : "Có gợi ý quy tắc"}{" "}
              · {p.room === "web" ? "Website" : "Kinh doanh"} ·{" "}
              {
                {
                  retail: "Tự bán",
                  affiliate: "Affiliate",
                  website: "Dịch vụ web",
                  unknown: "Chưa rõ hình thức",
                }[p.mode]
              }
            </strong>
            <p>{p.reason}</p>
            <p>
              {[p.product, p.customer, p.channel, p.deadline, p.budget]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p>Giới hạn · {p.limits.join(" · ")}</p>
            <p>Giả định · {p.assumptions.join(" · ")}</p>
            {p.questions.map((q) => (
              <p key={q}>{q}</p>
            ))}
            <ol>
              {p.steps.map((s, i) => (
                <li key={s.kind}>
                  {i + 1}. {capability(s.kind).deliverable} · {s.condition} ·{" "}
                  {staff[s.staff]} · Nháp nội bộ · cần duyệt{" "}
                  {i > 0 ? "sau bước " + i : ""}
                  <small>
                    {" "}
                    · {capability(s.kind).status} · Đầu vào cần có ·{" "}
                    {capability(s.kind).input}
                  </small>
                </li>
              ))}
            </ol>
            <small>
              Token vào / ra · {run.usage?.tokensIn ?? "—"} /{" "}
              {run.usage?.tokensOut ?? "—"} · Chưa ghi nhận chi phí
            </small>
            {g.state === "plan" &&
              run.status === "proposed" &&
              g.version === run.expected && (
                <form action={planningAction}>
                  {fields(run.id)}
                  <button name="planning" value="apply">
                    Chọn bản nháp AI để duyệt
                  </button>
                </form>
              )}
          </>
        )}
      {running ? (
        <form action={planningAction}>
          {fields(run.id)}
          <button name="planning" value="cancel">
            Hủy lượt phân tích
          </button>
        </form>
      ) : (
        !warning &&
        model &&
        g.state === "plan" &&
        g.plan_version === 1 &&
        g.runs.length < 3 && (
          <form action={planningAction}>
            {fields(randomUUID())}
            <PlanSubmit again={!!run} />
          </form>
        )
      )}
    </section>
  );
}
