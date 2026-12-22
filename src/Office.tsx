import { assignedDraft } from "./contentAssignment";
import { pendingHandoffs, stockedProduct } from "./proposalCampaign";
import { StockHandoff } from "./StockHandoff";
import { PublicStockReview } from "./PublicStockReview";
import { Photo } from "./Photo";
import { CampaignLinks } from "./CampaignLinks";
import { ProposalReview } from "./ProposalReview";
import { feedMarkets } from "./marketFeeds";
import { AgentEditor } from "./AgentEditor";
import { teamForTask } from "./handoff";
import { Overview, Portrait } from "./Overview";
import { Director } from "./Director";
import { useState, useRef } from "react";
import {
  Bot,
  Search,
  Package,
  PenTool,
  Megaphone,
  Headset,
  ChartColumn,
  ArrowRight,
  Send,
  ChevronRight,
  Plus,
  Trash2,
  Sparkles,
  ListChecks,
} from "lucide-react";
import {
  normalize,
  roles,
  assign,
  stages,
  type Props,
  type Task,
} from "./model";
const icons = [Bot, Search, Package, PenTool, Megaphone, Headset, ChartColumn];
export function Office({
  data,
  save,
  home,
  target,
  go,
}: {
  home: boolean;
  go: (n: number, id?: string, code?: string) => void;
} & Props) {
  const analyze = useRef<HTMLButtonElement>(null);
  const { agents, tasks } = data;
  const pending = home ? [] : pendingHandoffs(data);
  const [edit, set] = useState<Task | undefined>(() =>
      tasks.find((t) => t.id === target),
    ),
    [person, pick] = useState<number>(),
    [query, type] = useState("");
  function inspect(t: Task) {
    const code = teamForTask(data, t.id);
    if (code) go(1, undefined, code);
    else set(t);
  }
  function create() {
    const suggested = assign(query);
    set({
      id: "",
      title: query,
      agent:
        suggested >= 0 && agents[suggested].active
          ? suggested
          : Math.max(
              0,
              agents.findIndex((a) => a.active),
            ),
      stage: stages[0],
      time: "",
      result: "",
    });
  }
  function record(t: Task, remove = false) {
    const time = new Date().toLocaleString("vi-VN");
    const next = {
      ...t,
      title: t.title.trim(),
      time,
      id: t.id || Date.now().toString(),
    };
    const previous = tasks.find((x) => x.id === t.id);
    save({
      tasks: remove
        ? tasks.filter((x) => x.id !== t.id)
        : previous
          ? tasks.map((x) => (x.id === t.id ? next : x))
          : [next, ...tasks],
      agents: agents.map((a, i) =>
        i === t.agent || i === previous?.agent
          ? {
              ...a,
              history: [
                time +
                  " · " +
                  t.title +
                  " · " +
                  (remove
                    ? "Đã xóa"
                    : i !== t.agent
                      ? "Đã chuyển giao"
                      : t.stage + " " + t.result + " " + (t.review ?? "")),
                ...a.history,
              ],
            }
          : a,
      ),
    });
    set(undefined);
    type("");
  }
  const linked = edit && assignedDraft(data, edit);
  const taskMarket = feedMarkets.find((m) =>
    edit?.id.startsWith("source:" + m + ":"),
  );
  const active = agents.filter((a) => a.active).length;
  const running = tasks.filter((t) => t.stage === stages[1]).length;
  const metrics = [
    ["Nhân viên sẵn sàng", active, Bot, 1],
    ["Nhiệm vụ đang làm", running, ListChecks, 1],
    ["Sản phẩm trong kho", data.products.length, Package, 3],
  ] as const;

  return (
    <>
      <section className="hero">
        <strong>
          <Sparkles size={16} /> TRUNG TÂM ĐIỀU HÀNH AI
        </strong>
        <h1>{home ? "Xin chào, Giám đốc!" : "Giao việc cho đội ngũ AI"}</h1>
        <p>{active} nhân viên sẵn sàng nhận nhiệm vụ của bạn.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (/chien dich|ca doi|mau nay|san pham nay/.test(normalize(query)))
              analyze.current?.click();
            else create();
          }}
        >
          <input
            value={query}
            onChange={(e) => type(e.target.value)}
            placeholder="Bạn muốn giao việc gì hôm nay?"
          />
          <button className="primary" title="Giao việc">
            <Send />
            <span>Giao việc</span>
          </button>
        </form>
      </section>
      {pending.length > 0 && (
        <section className="my-4" aria-label="Chờ bàn giao">
          <h2>Đã nhập kho · {pending.length} chờ bàn giao</h2>
          <small>Chọn sản phẩm để giao cho Nội dung và Marketing.</small>
          {pending.map(({ task, product }) => (
            <button
              key={task.id}
              className="flex w-full items-center gap-3 py-3 text-left"
              onClick={() => set(task)}
            >
              <Photo p={product} compact />
              <span className="min-w-0 flex-1 break-words">
                {product.name}
                <small>
                  {product.code} · {product.price.toLocaleString("vi-VN")} ₫
                </small>
              </span>
              <ChevronRight className="shrink-0" />
            </button>
          ))}
        </section>
      )}
      <Director
        analyzeRef={analyze}
        data={data}
        save={save}
        go={go}
        query={query}
        type={type}
      />
      {home && (
        <div className="metrics">
          {metrics.map(([title, count, Icon, id], i) => (
            <button key={title} onClick={() => go(id)}>
              <i className={"c" + i}>
                <Icon />
              </i>
              <div>
                <small>{title}</small>
                <strong>
                  {count}
                  {!i && <em> / 7</em>}
                </strong>
              </div>
              <ChevronRight className="ml-auto" />
            </button>
          ))}
        </div>
      )}
      {home && <Overview data={data} />}
      {!home && (
        <section className="mt-4">
          <h2>Báo cáo cho giám đốc</h2>
          <p>
            {
              tasks.filter(
                (t) =>
                  t.result.trim() && (!t.review || t.review === "Chờ duyệt"),
              ).length
            }{" "}
            kết quả chờ duyệt · Đổi nhân viên trong nhiệm vụ để bàn giao.
          </p>
          {tasks
            .filter((t) => t.result.trim())
            .map((t) => (
              <button className="item" key={t.id} onClick={() => inspect(t)}>
                <div>
                  <b>{t.title}</b>
                  <small>
                    {agents[t.agent].name} · {t.review ?? "Chờ duyệt"}
                  </small>
                  <p>{t.result}</p>
                </div>
              </button>
            ))}
        </section>
      )}
      <div className="panels">
        <section>
          <div className="row">
            <h2>
              {home ? "Nhiệm vụ gần đây" : "Nhiệm vụ (" + tasks.length + ")"}
            </h2>
            <button className="accent" onClick={create}>
              <Plus /> Thêm mới
            </button>
          </div>
          {!tasks.length && <p>Chưa có nhiệm vụ</p>}
          {tasks.slice(0, home ? 4 : undefined).map((t) => {
            const Icon = icons[t.agent];
            return (
              <button className="item" key={t.id} onClick={() => inspect(t)}>
                <i className={"c" + t.agent}>
                  <Icon />
                </i>
                <div className="grow">
                  <b>{t.title}</b>
                  <small>
                    {agents[t.agent].name} · {roles[t.agent]}{" "}
                    {t.review && " · " + t.review}
                  </small>
                </div>
                <span className={"tag s" + stages.indexOf(t.stage)}>
                  {t.stage}
                </span>
              </button>
            );
          })}
          {home && (
            <button className="accent mx-auto mt-3" onClick={() => go(1)}>
              Xem tất cả nhiệm vụ <ArrowRight />
            </button>
          )}
        </section>
        <section>
          <div className="row">
            <h2>Đội ngũ AI</h2>
            <span className="tag s2">{active}/7 sẵn sàng</span>
          </div>
          {agents.map((x, i) => (
            <button className="item agent" key={i} onClick={() => pick(i)}>
              <i className={"c" + i}>
                <Portrait i={i} />
              </i>
              <div className="grow">
                <b>{x.name}</b>
                <small>{roles[i]}</small>
              </div>
              <span
                title={x.active ? "Sẵn sàng" : "Tạm dừng"}
                className={x.active ? "dot" : "dot off"}
              />
            </button>
          ))}
        </section>
      </div>
      {edit && (
        <div className="overlay">
          <form
            className="modal"
            onSubmit={(e) => {
              e.preventDefault();
              if (!edit.title.trim() || !agents[edit.agent].active)
                return alert("Cần nội dung và nhân viên sẵn sàng");
              record({
                ...edit,
                review: edit.result.trim()
                  ? (edit.review ?? "Chờ duyệt")
                  : undefined,
              });
            }}
          >
            <h2>{edit.id ? "Chi tiết nhiệm vụ" : "Giao nhiệm vụ"}</h2>
            <StockHandoff
              key={edit.id}
              task={edit}
              data={data}
              save={save}
              go={go}
            />
            {edit.publicListing && !stockedProduct(data, edit) && (
              <div className="with-photo">
                <Photo p={edit.publicListing} compact />
                <div className="min-w-0 break-words">
                  <b>{edit.publicListing.name}</b>
                  <a
                    href={edit.publicListing.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Đối chiếu nguồn sản phẩm ↗
                  </a>
                </div>
              </div>
            )}
            {linked === null ? (
              <small>Bản nháp đã bị xóa.</small>
            ) : linked ? (
              <button
                type="button"
                className="primary w-full"
                onClick={() => {
                  if (
                    tasks.find((t) => t.id === edit.id) === edit ||
                    confirm("Rời nhiệm vụ và bỏ các thay đổi chưa lưu?")
                  )
                    go(4, linked.id);
                }}
              >
                Mở bản nháp · {linked.approved ? "Đã duyệt" : "Chờ duyệt"}
              </button>
            ) : edit.proposal ? (
              <>
                <small>
                  Phân tích tự động theo quy tắc · Chỉ lưu kho khi bạn duyệt
                </small>
                <p className="team-result whitespace-pre-line">{edit.result}</p>
                <ProposalReview
                  go={go}
                  key={edit.id}
                  data={data}
                  task={edit}
                  save={save}
                  close={() => set(undefined)}
                />
              </>
            ) : (
              <small>
                {edit.publicListing
                  ? "Báo cáo theo quy tắc tại thời điểm giao việc · Duyệt báo cáo không tự nhập kho."
                  : "Phân công theo từ khóa · Cập nhật kết quả thủ công"}
              </small>
            )}
            {edit.publicListing && !edit.proposal && (
              <PublicStockReview
                key={edit.id}
                data={data}
                save={save}
                task={edit}
                go={go}
                close={() => set(undefined)}
              />
            )}
            <CampaignLinks
              task={edit}
              data={data}
              go={(page, id, code) => {
                if (
                  tasks.find((t) => t.id === edit.id) === edit ||
                  confirm("Rời nhiệm vụ và bỏ các thay đổi chưa lưu?")
                )
                  go(page, id, code);
              }}
            />
            {taskMarket && (
              <button
                type="button"
                className="accent min-h-11"
                onClick={() => {
                  const saved = tasks.find((t) => t.id === edit.id);
                  if (
                    saved !== edit &&
                    !confirm("Rời nhiệm vụ và bỏ các thay đổi chưa lưu?")
                  )
                    return;
                  go(2, "source:" + taskMarket);
                }}
              >
                Mở danh mục {taskMarket} →
              </button>
            )}
            <label>
              Nội dung
              <textarea
                required
                value={edit.title}
                onChange={(e) => set({ ...edit, title: e.target.value })}
              />
            </label>
            <label>
              Nhân viên
              <select
                value={edit.agent}
                onChange={(e) =>
                  set({ ...edit, agent: +e.target.value, review: "Chờ duyệt" })
                }
              >
                {agents.map((x, i) => (
                  <option key={i} value={i} disabled={!x.active}>
                    {x.name} · {roles[i]}
                    {!x.active && " (tạm dừng)"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Trạng thái
              <select
                value={edit.stage}
                onChange={(e) =>
                  set({ ...edit, stage: e.target.value as Task["stage"] })
                }
              >
                {stages.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Kết quả
              <textarea
                value={edit.result}
                onChange={(e) =>
                  set({ ...edit, result: e.target.value, review: "Chờ duyệt" })
                }
              />
            </label>
            {edit.result.trim() && (
              <label>
                Giám đốc xét duyệt
                <select
                  value={edit.review ?? "Chờ duyệt"}
                  onChange={(e) =>
                    set({ ...edit, review: e.target.value as Task["review"] })
                  }
                >
                  <option>Chờ duyệt</option>
                  <option>Đã duyệt</option>
                  <option>Từ chối</option>
                </select>
              </label>
            )}
            <div className="row">
              {edit.id && (
                <button
                  type="button"
                  title="Xóa nhiệm vụ"
                  onClick={() => confirm("Xóa nhiệm vụ?") && record(edit, true)}
                >
                  <Trash2 />
                </button>
              )}
              <button type="button" onClick={() => set(undefined)}>
                Hủy
              </button>
              <button className="primary">Lưu nhiệm vụ</button>
            </div>
          </form>
        </div>
      )}
      {person !== undefined && (
        <AgentEditor data={data} save={save} person={person} pick={pick} />
      )}
    </>
  );
}
