import { randomUUID } from "node:crypto";
import { planningAction } from "@/lib/planning-actions";
import { localModel } from "@/lib/drafting";
import { notices } from "@/lib/planner";
import { staff } from "@/lib/catalog";
import type { Objective } from "@/lib/operations";
import { PlanSubmit } from "./plan-submit";

export function AIProposal({ g, scope }: { g: Objective; scope: string }) {
  const model = localModel(),
    run = g.runs?.[0],
    p = run?.result;
  const running = run?.status === "running" && !run.expired;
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
      {p && (
        <>
          <strong>
            AI cục bộ · {p.room === "web" ? "Website" : "Kinh doanh"} ·{" "}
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
                {i + 1}. {s.condition} · {staff[s.staff]} · Nháp nội bộ · cần
                duyệt {i > 0 ? "sau bước " + i : ""}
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
