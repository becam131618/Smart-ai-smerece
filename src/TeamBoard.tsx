import { rememberTeam } from "./workspace";
import { ProductLinks } from "./ResumeTeam";
import { DeskLinks, StartTeam, TeamDesk, InlineReview } from "./TeamDesk";
import { TeamAssistant } from "./TeamAssistant";
import { shopeeBrief } from "./shopeeAnalysis";
import { teamWork } from "./teamWork";
import { TeamActivity } from "./TeamActivity";
import { DraftActions } from "./DraftActions";
import { useState, useEffect } from "react";
import { ArrowRight, Check, UsersRound } from "lucide-react";
import type { Plan } from "./director";
import { handoff, planTeam, stopTeam, teamState } from "./handoff";
import { roles, type Props } from "./model";
import { money } from "./services";
import { current } from "./content";
import { Photo } from "./Photo";
import { Portrait } from "./Overview";

type Navigate = (page: number, id?: string, code?: string) => void;
export function TeamList({
  data,
  go,
  now,
}: Pick<Props, "data"> & { go: Navigate; now: number }) {
  const [code, pick] = useState("");
  return (
    <section className="mb-4">
      <h2 className="flex gap-2 items-center">
        <UsersRound /> Công việc theo sản phẩm
      </h2>
      <small>
        Chọn sản phẩm để xem phân công trước khi bắt đầu hoặc tiếp tục công việc
        đã lưu.
      </small>
      <label className="block mt-3">
        Sản phẩm trong kho
        <select
          aria-label="Sản phẩm trong kho"
          value={code}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">Chọn sản phẩm</option>
          {data.products.map((p) => (
            <option key={p.code} value={p.code}>
              {p.code} · {p.name}
              {p.origin === "Mẫu" ? " (Mẫu)" : ""}
            </option>
          ))}
        </select>
      </label>
      {code && (
        <button
          className="primary w-full mt-2"
          onClick={() => go(1, undefined, code)}
        >
          Xem phân công <ArrowRight />
        </button>
      )}
      {data.teams.map((team) => {
        const { latest, approved, label } = teamState(data, team);
        const work = teamWork(data, team, now);
        return (
          <button
            className="item"
            key={team.product.code}
            onClick={() => go(1, undefined, team.product.code)}
          >
            <div className="grow min-w-0">
              <b>
                {team.product.name}
                {team.product.origin === "Mẫu" || team.product.research?.sample
                  ? " · Mẫu"
                  : ""}
              </b>
              <small>
                {team.product.code} · {approved}/7 ·{" "}
                {data.agents[latest.agent].name}
              </small>
              <span className="accent">{label}</span>
              {work?.next && (
                <small>
                  {work.next.label} · {work.next.detail}
                </small>
              )}
            </div>
            <ArrowRight />
          </button>
        );
      })}
    </section>
  );
}

export function TeamBoard({
  data,
  save,
  code,
  now,
  go,
}: Props & { code: string; now: number; go: Navigate }) {
  const product = data.products.find((p) => p.code === code);
  const team = data.teams.find((t) => t.product.code === code);
  useEffect(() => {
    if (team) rememberTeam(team.tasks[0]);
  }, [team]);
  const state = team && teamState(data, team);
  const [plan, prepare] = useState<Plan>();
  const [editing, setEditing] = useState(false);
  const [text, write] = useState("");
  const [error, tell] = useState("");
  useEffect(() => {
    if (!product) return;
    let mounted = true;
    planTeam(product)
      .then((p) => {
        if (mounted) prepare(p);
      })
      .catch((e) => {
        if (mounted) tell(e.message);
      });
    return () => {
      mounted = false;
    };
  }, [product]);
  const work = team && teamWork(data, team, now);
  const task = state?.latest;
  const rejected = task?.review === "Từ chối";
  const currentStep = task?.agent ?? 0;
  const worker = data.agents[currentStep];
  const previous =
    team && data.tasks.find((t) => t.id === team.tasks[currentStep - 1]);
  const display = team?.product ?? product;
  function apply(action: Parameters<typeof handoff>[2]) {
    if (!plan) return;
    try {
      save(handoff(data, plan, action));
      tell("");
      setEditing(false);
      write("");
      window.scrollTo(0, 0);
    } catch (e) {
      tell((e as Error).message);
    }
  }
  if (!display) return <section>Sản phẩm không còn trong kho.</section>;
  return (
    <div className="team-board space-y-4">
      <section>
        <div className="row">
          <h2>Giao việc theo sản phẩm</h2>
          <span className="tag s2">{state?.approved ?? 0}/7</span>
        </div>
        {team?.brief?.campaignCode && (
          <small>Chiến dịch · {team.brief.campaignCode}</small>
        )}
        <div className="with-photo my-3">
          {!state?.stale && <Photo p={product} compact />}
          <div>
            <b>{display.name}</b>
            <small>
              {display.code} · {money(display)}
            </small>
            <small>
              {display.origin === "Mẫu" || display.research?.sample
                ? "Sản phẩm mẫu"
                : display.seller}
            </small>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-3" aria-hidden="true">
          {roles.map((role, i) => (
            <span
              key={role}
              className={
                i < (state?.approved ?? 0)
                  ? "step done"
                  : i === currentStep
                    ? "step active"
                    : "step"
              }
            />
          ))}
        </div>
        <small>
          AI mô phỏng trên thiết bị. Bạn duyệt từng kết quả trước khi chuyển
          việc. Không tự đăng bài hay gửi tin.
        </small>
        {display.shopeeInfo && !state?.stale && (
          <div className="team-result mt-2">
            <b>Dữ liệu Shopee khi lưu kho</b>
            <p>{shopeeBrief(display, now)}</p>
            <small>
              {display.feedCommission == null
                ? "Chưa rõ hoa hồng"
                : "Hoa hồng nguồn tối đa " + display.feedCommission + "%"}{" "}
              ·{" "}
              {display.affiliate
                ? "Đã gắn liên kết tiếp thị"
                : "Chưa gắn liên kết tiếp thị"}
            </small>
          </div>
        )}
        {display.url && !state?.stale && (
          <a href={display.url} target="_blank" rel="noreferrer">
            Đối chiếu sản phẩm gốc ↗
          </a>
        )}
        {team && !state?.stale && (
          <>
            <DeskLinks hasDrafts={!!team.drafts.length} />
            <ProductLinks team={team} now={now} data={data} go={go} />
          </>
        )}
      </section>
      {state?.stale ? (
        <section>
          <b>Sản phẩm đã thay đổi hoặc bị xóa.</b>
          <p>
            Đã dừng bàn giao. Hãy kiểm tra kho và đóng quy trình cũ trước khi
            lập lại.
          </p>
        </section>
      ) : !team ? (
        <section>
          <h2>Phân công 7 nhân viên</h2>
          <p className="my-2">
            Đến bước nội dung, ứng dụng sẽ tạo hai bản nháp Facebook và TikTok
            để bạn xem riêng.
          </p>
          {plan?.steps.map((s) => (
            <div className="flex items-center gap-3 py-2" key={s.agent}>
              <Portrait i={s.agent} />
              <div>
                <b>{s.title.slice(code.length + 3)}</b>
                <small>
                  {data.agents[s.agent].name} · {roles[s.agent]}
                  {!data.agents[s.agent].active && " · Tạm dừng"}
                </small>
              </div>
            </div>
          ))}
          <StartTeam
            product={display}
            plan={plan}
            now={now}
            start={(brief) => apply({ type: "start", brief })}
          />
        </section>
      ) : task && !state?.complete ? (
        <section>
          <small>
            Bước {currentStep + 1} · {state?.label}
          </small>
          <div className="flex items-center gap-3 my-2">
            <Portrait i={currentStep} />
            <div>
              <h2>
                {worker.name} · {roles[currentStep]}
              </h2>
              <small>
                {worker.permission}
                {!worker.active && " · Tạm dừng"}
              </small>
            </div>
          </div>
          {previous && (
            <details>
              <summary>Bàn giao từ {data.agents[previous.agent].name}</summary>
              <p>{previous.result}</p>
            </details>
          )}
          <div className="team-result my-3">{task.result}</div>
          {team.feedback && (
            <p className="mb-3">Yêu cầu sửa · {team.feedback}</p>
          )}
          {plan && worker.active && !editing && (
            <TeamAssistant
              key={task.id + task.review}
              team={team}
              task={task}
              tasks={data.tasks}
              apply={(text) => apply({ type: "suggest", id: task.id, text })}
            />
          )}
          {rejected || editing ? (
            <div className="space-y-2">
              <label>
                {rejected ? "Sửa kết quả theo yêu cầu" : "Điểm cần sửa"}
                <textarea
                  value={text}
                  onChange={(e) => write(e.target.value)}
                  rows={rejected ? 5 : 2}
                />
              </label>
              <small>Chỉnh sửa thủ công trên thiết bị.</small>
              <div className="row">
                {!rejected && (
                  <button
                    onClick={() => {
                      setEditing(false);
                      write("");
                      tell("");
                    }}
                  >
                    Hủy
                  </button>
                )}
                <button
                  className="primary grow"
                  onClick={() =>
                    apply({
                      type: rejected ? "revise" : "reject",
                      id: task.id,
                      text,
                    })
                  }
                >
                  {rejected ? "Trình lại kết quả" : "Trả lại để sửa"}
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                className="primary w-full"
                disabled={!plan}
                onClick={() => apply({ type: "approve", id: task.id })}
              >
                <Check />
                {currentStep === 6
                  ? "Duyệt bước cuối"
                  : "Duyệt và chuyển cho " + data.agents[currentStep + 1].name}
              </button>
              <button
                className="accent w-full"
                onClick={() => {
                  setEditing(true);
                  write("");
                  tell("");
                }}
              >
                Yêu cầu sửa
              </button>
            </>
          )}
        </section>
      ) : (
        <section>
          <h2>Đã duyệt 7 kết quả</h2>
          <p>
            Đã hoàn tất bàn giao. Bài viết và lịch đăng cần được duyệt riêng.
          </p>
        </section>
      )}
      {team && !state?.stale && (
        <TeamDesk data={data} team={team} plan={plan} now={now} />
      )}
      {team && work && (!!work.slots.length || !!work.clients.length) && (
        <TeamActivity team={team} work={work} data={data} save={save} go={go} />
      )}
      {error && <section role="alert">{error}</section>}
      {team && !state?.stale && !!team.drafts.length && (
        <section id="team-copy" className="scroll-mt-20">
          <h2>Bản nháp của quy trình</h2>
          <small>
            Duyệt kết quả công việc và duyệt đăng nội dung là hai thao tác
            riêng.
          </small>
          {team.drafts.map((id) => {
            const draft = data.drafts.find(
              (d) => d.id === id && d.code === code,
            );
            return draft ? (
              <div key={id}>
                <button className="item" onClick={() => go(4, id)}>
                  <div className="grow">
                    <b>{draft.format}</b>
                    <small>
                      {!current(draft, product)
                        ? "Cần tạo lại"
                        : draft.approved
                          ? "Đã duyệt"
                          : "Chờ duyệt nội dung"}
                    </small>
                  </div>
                  <ArrowRight />
                </button>
                {current(draft, product) && (
                  <InlineReview
                    data={data}
                    save={save}
                    team={team}
                    draft={draft}
                  />
                )}
                <DraftActions data={data} save={save} draft={draft} go={go} />
              </div>
            ) : (
              <small key={id}>Bản nháp không còn trong thư viện.</small>
            );
          })}
        </section>
      )}
      {team && (
        <section>
          <details>
            <summary>Lịch sử bàn giao ({team.tasks.length})</summary>
            {team.tasks.map((id) => {
              const t = data.tasks.find((item) => item.id === id)!;
              return (
                <div key={id} className="py-2">
                  <b>
                    {data.agents[t.agent].name} · {t.review}
                  </b>
                  <small>{t.time}</small>
                  <p>{t.result}</p>
                </div>
              );
            })}
          </details>
          <button
            className="mt-2 w-full"
            onClick={() => {
              if (
                confirm(
                  "Đóng quy trình và bỏ nhiệm vụ đang chờ? Giữ bản nháp, nhiệm vụ đã duyệt và lịch sử nhân viên.",
                )
              ) {
                save(stopTeam(data, team));
                go(1);
              }
            }}
          >
            Đóng quy trình
          </button>
        </section>
      )}
      <button className="accent w-full" onClick={() => go(1)}>
        Về Văn phòng AI
      </button>
    </div>
  );
}
