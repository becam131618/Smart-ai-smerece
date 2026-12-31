import { ExecutionPanel } from "./execution-panel";
import { AIProposal } from "./ai-proposal";
import { randomUUID } from "node:crypto";
import type { User } from "@/lib/db";
import { staff } from "@/lib/catalog";
import { coordinate } from "@/lib/objective-actions";
import {
  actions,
  profile,
  states,
  internalTool,
  type Objective,
} from "@/lib/operations";

function controls(g: Objective, user: User) {
  const s = g.steps[g.position];
  const button = (op: keyof typeof actions, label: string = actions[op]) => (
    <button type="submit" name="command" value={op}>
      {label}
    </button>
  );
  const tools = user.permissions.includes("tools.use");
  if (g.state === "done" || g.state === "cancelled") return null;
  return (
    <form className="stack" action={coordinate}>
      <input type="hidden" name="scope" value={user.office_id!} />
      <input type="hidden" name="goal" value={g.id} />
      <input type="hidden" name="version" value={g.version} />
      {g.state === "plan" && (g.plan_version===1||tools) && button("approve")}
      {!tools && <p>Cần quyền sử dụng công cụ để thực hiện các bước.</p>}
      {tools && (
        <>
          {g.state === "ready" && !g.automatic && button("start")}
          {g.state === "paused" && button("resume")}
          {g.state === "running" && !g.automatic &&
            (s.runner === user.id ? (
              <>
                <label>
                  Kết quả và nguồn tham khảo hoặc lý do lỗi
                  <textarea
                    name="result"
                    maxLength={2000}
                    placeholder="Không nhập thông tin bí mật hoặc dữ liệu tài chính."
                  />
                </label>
                {!g.executions.some(x=>x.status==="running")&&button("submit")}
                {!g.executions.some(x=>x.status==="running")&&button("fixture")}
                {button("fail")}
              </>
            ) : (
              <p>Đang chờ người bắt đầu bước nộp kết quả.</p>
            ))}
          {g.state === "review" && (
            <>
              {button(
                "accept",
                s.kind === "analysis"
                  ? "Duyệt sản phẩm"
                  : s.kind === "content"
                    ? "Duyệt nội dung"
                    : actions.accept,
              )}
              {button("reject")}
            </>
          )}
          {g.state === "failed" && !g.automatic &&
            (s.attempts < internalTool.attempts ? (
              button("retry")
            ) : (
              <p>Đã hết lượt thử.</p>
            ))}
        </>
      )}
      {g.state !== "paused" && button("pause")}
      <details>
        <summary>Hủy kế hoạch…</summary>
        <p>Không thể tiếp tục sau khi hủy.</p>
        {button("cancel")}
      </details>
    </form>
  );
}

export function Objectives({
  scope,
  user,
  goals,
  full,
}: {
  scope: string;
  user: User;
  goals: Objective[];
  full: boolean;
}) {
  return (
    <section
      className="stack"
      id="objectives"
      style={{ overflowWrap: "anywhere" }}
    >
      <form className="panel stack" action={coordinate}>
        <h3>Giao mục tiêu theo kế hoạch</h3>
        <p>
          Tạo kế hoạch theo quy tắc, sau đó có thể yêu cầu Ollama đề xuất bản nháp. Không chi tiền hoặc công bố ra ngoài.
        </p>
        <input type="hidden" name="scope" value={scope} />
        <input type="hidden" name="nonce" value={randomUUID()} />
        <label>
          Mục tiêu
          <textarea
            name="objective"
            required
            maxLength={2000}
            placeholder="Ví dụ, thiết kế website giới thiệu dịch vụ"
          />
        </label>
        <label>
          Phòng phụ trách
          <select name="department">
            <option value="">Nhận diện từ yêu cầu</option>
            <option value="business">Kinh doanh</option>
            <option value="web">Thiết kế website</option>
          </select>
        </label>
        <details>
          <summary>Điều kiện và giới hạn</summary>
          <label>
            Hình thức kinh doanh
            <select name="mode">
              <option value="">Theo yêu cầu</option>
              <option>Affiliate</option>
              <option>Bán hàng</option>
            </select>
          </label>
          <label>
            Ưu tiên
            <select name="priority">
              <option value="">Chưa đặt</option>
              <option value="normal">Bình thường</option>
              <option value="high">Cao</option>
            </select>
          </label>
          <label>
            Thời hạn
            <input name="deadline" type="date" />
          </label>
          {user.role === "workspace_owner" && (
            <label>
              Ngân sách dự kiến (VND)
              <input name="budget" inputMode="numeric" pattern="[0-9]{1,15}" />
            </label>
          )}
          <label>
            Điều kiện thành công
            <input name="success" maxLength={500} />
          </label>
          <label>
            Giới hạn thực hiện
            <input name="limits" maxLength={500} />
          </label>
        </details>
        <button
          className="primary"
          name="command"
          value="planGoal"
          disabled={full}
        >
          {full ? "Đã hết hạn mức" : actions.create}
        </button>
      </form>
      {goals.map((g) => {
        const step = g.steps[g.position];
        const done = g.steps.filter((s) => s.state === "done").length;
        return (
          <article id={"goal-" + g.id} className="panel stack" key={g.id}>
            <small>
              {g.department === "web" ? "Thiết kế website" : "Kinh doanh"}{" "}
              {g.mode} · Kế hoạch v{g.plan_version} · {states[g.state]}
            </small>
            <h3>{g.request}</h3>
            {g.priority && (
              <p>Ưu tiên {g.priority === "high" ? "cao" : "bình thường"}</p>
            )}
            {g.deadline && <p>Hạn {g.deadline.toLocaleDateString("vi-VN")}</p>}
            {g.budget && (
              <p>Ngân sách đề xuất {g.budget} VND · Chưa duyệt chi</p>
            )}
            {g.success && <p>Đạt khi {g.success}</p>}
            {g.limits && <p>Giới hạn · {g.limits}</p>}
            {user.id===g.creator && user.permissions.includes("tools.use") && <AIProposal g={g} scope={scope}/>}
            <strong>{g.plan_version>1?"Kế hoạch AI đã chọn":"Kế hoạch theo quy tắc"}</strong>
            <progress aria-label="Số bước hoàn thành" value={done} max={g.steps.length} />
            <small>
              {done}/{g.steps.length} bước đã duyệt · Mỗi bước cần kết quả và người duyệt. Chi phí chưa ghi nhận.
            </small>
            <ol>
              {g.steps.map((s, i) => (
                <li key={s.id}>
                  <strong>
                    {i + 1}. {profile(s.kind).deliverable}
                  </strong>
                  <p>
                    {staff[s.staff]} · {i ? "Sau bước " + i : "Từ mục tiêu"} ·{" "}
                    {states[s.state]}
                  </p>
                  {s.output && (
                    <p>
                      {s.output.sample ? "Có dữ liệu mẫu" : s.output.provider==="ai"?"AI và quy tắc":s.output.provider==="rules"?"Quy tắc":"Thủ công"} · v
                      {s.output.version} · {s.output.text}
                    </p>
                  )}
                </li>
              ))}
            </ol>
            <strong>
              Bước {g.position + 1} · {profile(step.kind).deliverable} ·{" "}
              {step.attempts}/3 lượt
            </strong>
            {step.input?.text && (
              <p>
                Đầu vào đã duyệt v{step.input.version}{" "}
                {step.input.sample ? "(mẫu thử)" : ""} · {step.input.text}
              </p>
            )}
            {step.error && <p role="alert">{step.error}</p>}
            <ExecutionPanel g={g} user={user}/>
            {controls(g, user)}
            <details>
              <summary>Nhật ký hoạt động</summary>
              {g.journal.map((e) => (
                <p key={e.version}>
                  {new Date(e.at).toLocaleString("vi-VN")} · v{e.version} ·{" "}
                  {actions[e.action]}
                  {e.action === "submit" || e.action === "fixture"
                    ? " · " + e.step?.output?.text
                    : ""}
                  {e.action === "fail" ? " · " + e.step?.error : ""}
                </p>
              ))}
            </details>
          </article>
        );
      })}
    </section>
  );
}
