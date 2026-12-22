import { DraftApproval } from "./DraftApproval";
import { useState } from "react";
import {
  roles,
  teamBrief,
  type Props,
  type Product,
  type Team,
  type TeamBrief,
  type Draft,
} from "./model";
import type { Plan } from "./director";
import { teamNote, approveTeamDraft, breakEven } from "./teamNote";
import { renderDraft } from "./content";
import { recover } from "./workspace";
import { consult } from "./consulting";
import { Link } from "./Products";
import { money } from "./services";

export function StartTeam({
  product,
  plan,
  preview,
  start,
  now,
}: {
  product: Product;
  plan?: Plan;
  preview?: (brief: TeamBrief) => React.ReactNode;
  start: (brief?: TeamBrief) => void;
  now: number;
}) {
  const [input, write] = useState({ audience: "", highlight: "", budget: "" });
  const [code, setCode] = useState("");
  const result = teamBrief.safeParse({
    campaignCode: code.trim() || undefined,
    ...input,
    budget: Number(input.budget),
  });
  const b = result.data;
  const note = b && breakEven(product, b.budget, now);
  return (
    <div className="grid gap-3 mt-3">
      <details>
        <summary>Yêu cầu chung cho cả đội (tùy chọn)</summary>
        <div className="grid gap-2 mt-2">
          <label>
            Khách hàng mục tiêu
            <input
              maxLength={200}
              placeholder="Ví dụ: sinh viên ở trọ"
              value={input.audience}
              onChange={(e) => write({ ...input, audience: e.target.value })}
            />
          </label>
          <label>
            Đặc điểm đã kiểm chứng
            <input
              maxLength={200}
              placeholder="Chỉ nhập thông tin đúng với phân loại"
              value={input.highlight}
              onChange={(e) => write({ ...input, highlight: e.target.value })}
            />
          </label>
          {product.origin !== "Mẫu" && !product.research?.sample && (
            <label>
              Mã chiến dịch (tùy chọn)
              <input
                name="campaignCode"
                autoCapitalize="none"
                maxLength={48}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <small>
                Dùng mã riêng để theo dõi ngân sách quảng cáo và đơn trong Báo
                cáo. Không tự gắn mã vào liên kết.
              </small>
            </label>
          )}
          <label>
            Chi phí dự kiến (₫)
            <input
              inputMode="numeric"
              placeholder="Chưa đặt ngân sách"
              value={input.budget}
              onChange={(e) => write({ ...input, budget: e.target.value })}
            />
          </label>
          <small>
            Không nhập liên kết hay thông tin cá nhân. Yêu cầu được lưu khi bắt
            đầu và dùng cho hai bản nháp. Không phát sinh chi phí.
          </small>
        </div>
      </details>
      {!b || !/^[0-9]*$/.test(input.budget) ? (
        <p role="alert">
          Bỏ liên kết và nhập số tiền nguyên từ 0 đến 1 tỷ đồng. Mã bắt đầu bằng
          chữ hoặc số, chỉ dùng chữ không dấu, số, gạch ngang và gạch dưới.
        </p>
      ) : (
        <>
          {preview?.(b)}
          {note && <p className="team-result">{note}</p>}
          <button
            className="primary w-full"
            disabled={!plan}
            onClick={() =>
              start(
                b.campaignCode || b.audience || b.highlight || b.budget
                  ? b
                  : undefined,
              )
            }
          >
            {preview ? "Lưu kho và bắt đầu giao việc" : "Bắt đầu giao việc"}
          </button>
        </>
      )}
    </div>
  );
}

export function DeskLinks({ hasDrafts }: { hasDrafts: boolean }) {
  function jump(id: string) {
    const node = document.getElementById(id);
    if (node instanceof HTMLDetailsElement) node.open = true;
    node?.scrollIntoView({ block: "start" });
  }
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <button className="accent" onClick={() => jump("team-desk")}>
        Xem 7 vai trò
      </button>
      <button className="accent" onClick={() => jump("team-chat")}>
        Thử trả lời khách
      </button>
      {hasDrafts && (
        <button className="accent" onClick={() => jump("team-copy")}>
          Xem bài của đội
        </button>
      )}
    </div>
  );
}
export function TeamDesk({
  data,
  team,
  plan,
  now,
}: {
  data: Props["data"];
  team: Team;
  plan?: Plan;
  now: number;
}) {
  const p = team.product;
  const b = team.brief;
  const [question, ask] = useState("");
  const response =
    question && consult(question, data.products, { focus: p, need: "" }, p);
  return (
    <section id="team-desk" className="scroll-mt-20">
      <h2>Điều phối 7 vai trò</h2>
      {b && (
        <p className="my-2 break-words">
          {[
            b.audience,
            b.highlight,
            b.budget ? b.budget.toLocaleString("vi-VN") + " ₫ dự kiến" : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      <small>
        Chạm từng vai trò để xem kết quả hoặc dự kiến. Bước chưa giao chưa tạo
        nhiệm vụ.
      </small>
      {roles.map((role, i) => {
        const task = data.tasks.find((t) => t.id === team.tasks[i]);
        const agent = data.agents[i];
        const step = plan?.steps[i];
        return (
          <details key={role} className="border-b border-slate-400/20 py-2">
            <summary>
              {i + 1}. {agent.name} · {role}
              <small>
                {task?.review ?? "Chưa giao"}
                {!agent.active && " · Tạm dừng"}
              </small>
            </summary>
            <div className="whitespace-pre-wrap break-words my-2">
              {task?.result ??
                (step
                  ? "Dự kiến · " + step.result + teamNote(i, p, b, now)
                  : "Đang chuẩn bị")}
            </div>
          </details>
        );
      })}
      <details id="team-chat" className="mt-3 scroll-mt-20">
        <summary>Thử tư vấn ngay tại đây</summary>
        <small>Chọn tình huống mô phỏng. Không gửi tin cho khách.</small>
        <div className="flex flex-wrap gap-1">
          {["Giá bao nhiêu?", "Còn hàng không?", "Có mẫu nào rẻ hơn?"].map(
            (q) => (
              <button
                key={q}
                className="accent"
                aria-pressed={question === q}
                onClick={() => ask(q)}
              >
                {q}
              </button>
            ),
          )}
        </div>
        {response && (
          <div className="team-result" role="status">
            <p>{response.reply}</p>
            {response.matches.map((x) => (
              <div className="py-2" key={x.code}>
                <b>
                  {x.name} · {money(x)}
                </b>
                <small>
                  {x.code}
                  {x.origin === "Mẫu" && " · Mẫu"}
                </small>
                <Link p={x} />
              </div>
            ))}
          </div>
        )}
      </details>
    </section>
  );
}
export function InlineReview({
  data,
  save,
  team,
  draft,
}: { team: Team; draft: Draft } & Props) {
  const product = data.products.find((p) => p.code === draft.code);
  const [error, tell] = useState("");
  return (
    <details className="py-2">
      <summary>Xem tại đây · {draft.format}</summary>
      <p className="whitespace-pre-wrap break-words my-3">
        {renderDraft(draft)}
      </p>
      {!draft.approved && product && (
        <DraftApproval
          p={product}
          d={draft}
          label="Duyệt riêng bài này"
          approve={() => {
            if (recover(draft) !== draft.body)
              return tell(
                "Có chỉnh sửa chưa lưu. Mở bài trong Xưởng nội dung để kiểm tra.",
              );
            try {
              save(approveTeamDraft(data, team, draft.id, Date.now()));
              tell("");
            } catch (e) {
              tell((e as Error).message);
            }
          }}
        />
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
