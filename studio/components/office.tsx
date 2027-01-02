import {MarketScout} from "./market-scout";
import { Observations } from "./observations";
import { states, type Objective } from "@/lib/operations";
import { Objectives } from "./objectives";
import { Sessions } from "./sessions";
import { PrimaryButton } from "@/components/ui/primary-button";
import { queues } from "@/lib/overview";
import { Overview, ReviewList } from "./overview";
import { MarketCheck } from "./market-check";
import { OllamaCheck } from "./ollama-check";
import { EveningReport } from "./evening";
import { Memberships, AssignedWork } from "./members";
import { labels as roleLabels, manages } from "@/lib/permissions";
import { Daily } from "./daily";
import { RoomPerformance } from "./room-performance";
import { MorningReport } from "./morning";
import { Coordination, WorkQueue } from "./coordination";
import { OfficeFinance } from "./office-finance";
import { BusinessReport } from "./business-report";
import { Quotes } from "./quotes";
import { quoteRows } from "@/lib/quotes";
import { MarketingReview } from "./marketing-review";
import { DirectorReport } from "./director-report";
import { Hunt } from "./hunt";
import { paired } from "@/lib/discovery";
import { Room, People, Records, Shortcuts, roomName } from "./rooms";
import { Product } from "./product";
import { rooms } from "@/lib/rooms";
import Link from "next/link";
import { ArrowRight, Check, Pause, Play, UserRound, Plus } from "lucide-react";
import { rejectProduct, task } from "@/lib/actions";
import { actions, staff, stages } from "@/lib/catalog";
import type { Space, Task } from "@/lib/db";
const routes = ["source", "analysis", "strategy", "sales", "director"];
const prompts = [
  "Tên sản phẩm, liên kết gốc, giá và dấu hiệu nhu cầu",
  "Sản phẩm bạn chọn và lý do phê duyệt",
  "Kênh, lịch đăng, nội dung và ngân sách",
  "Kịch bản tư vấn, lưu ý và liên kết đã kiểm tra",
];
const labels = [
  "Gửi để duyệt",
  "Duyệt sản phẩm",
  "Duyệt kế hoạch",
  "Hoàn thành",
];
function Team() {
  return (
    <section className="panel">
      <h3>Nhân viên AI</h3>
      <p>Phân công nội bộ · Quản lý phê duyệt</p>
      {staff.map((s) => (
        <div key={s} className="line">
          <UserRound />
          {s}
        </div>
      ))}
    </section>
  );
}
function Flow({ stage, id }: { stage: number; id?: string }) {
  return (
    <ol className="flow">
      {stages.map((s, i) => (
        <li
          key={s}
          className={stage === i ? "current" : stage > i ? "done" : ""}
        >
          <Link href={"?m=" + routes[i] + (id ? "&id=" + id : "")}>
            <i>{stage > i ? <Check /> : i + 1}</i>
            {s}
          </Link>
        </li>
      ))}
    </ol>
  );
}
function reviewHistory(t: Task) {
  let index = 0;
  return t.history.map(h => {
    if (h.action === "reject") index = 0;
    const label = h.action === "approve"
      ? (index === 0 ? "Trình sản phẩm" : stages[index] + " · Đã xác nhận")
      : actions[h.action];
    if (h.action === "approve") index++;
    return { ...h, label };
  });
}
function Review({ t, edit, allowQuotes }: { t: Task; edit: boolean; allowQuotes:boolean }) {
  const ids = (
    <>
      <input type="hidden" name="id" value={t.id} />
      <input type="hidden" name="version" value={t.version} />
      {t.stage === 2 && <input type="hidden" name="reportRevision" value={t.library_version} />}
    </>
  );
  const history = reviewHistory(t);
  return (
    <article id="task-review" className="panel stack">
      <div className="row flex-wrap">
        <h3 className="mr-auto">{t.title}</h3>
        {edit && t.stage < 4 && (
          <form action={task}>
            {ids}
            <button
              name="op"
              value={t.paused ? "resume" : "pause"}
              className="outlineBtn"
            >
              {t.paused ? (
                <>
                  <Play />
                  Tiếp tục
                </>
              ) : (
                <>
                  <Pause />
                  Tạm dừng
                </>
              )}
            </button>
          </form>
        )}
      </div>
      <Flow stage={t.stage} id={t.id} />
      <Coordination t={t} edit={edit} />
      <Product t={t} />
      <DirectorReport t={t} edit={edit} />
      <MarketingReview t={t} />
      {t.stage >= 3 && <Quotes t={t} edit={edit && allowQuotes} director />}
      {edit && t.stage === 0 && !t.paused && (
        <Link className="primary" href={"?m=source&id=" + t.id}>
          Tìm và xếp hạng sản phẩm <ArrowRight />
        </Link>
      )}
      <Shortcuts t={t} />
      <Records t={t} />
      {t.paused ? (
        <p>Đang tạm dừng</p>
      ) : (
        edit &&
        t.stage < 4 && !quoteRows(t).some(row => row.quote.status === "pending") && (
          <form className="stack" action={task}>
            {ids}
            <label>
              Kiểm duyệt · {stages[t.stage]}
              <textarea
                name="note"
                required
                maxLength={500}
                placeholder={prompts[t.stage]}
              />
            </label>
            <PrimaryButton name="op" value="approve">
              {labels[t.stage]}
              <ArrowRight />
            </PrimaryButton>
          </form>
        )
      )}
      {edit && t.stage === 1 && !t.paused && (
        <details className="recommendation">
          <summary>Từ chối và yêu cầu tìm sản phẩm khác</summary>
          <form className="stack mt-3" action={rejectProduct}>
            {ids}
            <label>Lý do từ chối và yêu cầu thay thế
              <textarea name="reason" required maxLength={500}
                placeholder="Ví dụ, phí vận chuyển cao. Tìm nhà bán có kho gần hơn." />
            </label>
            <small>Phiếu sản phẩm và đánh giá hiện tại sẽ chuyển vào lịch sử. Nhiệm vụ trở về Nguồn.</small>
            <button type="submit" className="outlineBtn">Xác nhận từ chối</button>
          </form>
        </details>
      )}
      <details open>
        <summary>Lịch sử nhiệm vụ</summary>
        {history.map((h, i) => (
          <div className="entry" key={i}>
            <small>
              {h.label}{h.room && " · " + roomName(h.room) + " · Hạn " + h.due + (h.urgent ? " · Ưu tiên cao" : "")}{" "}
              ·{" "}
              {new Date(h.at).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              })}
            </small>
            {h.action === "reject" && (
              <div>
                <b>{h.source?.name}</b>
                {h.source?.link && <p>{h.source.link}</p>}
                {h.analysis && <details>
                  <summary>Đánh giá trước khi từ chối</summary>
                  {rooms.analysis.fields.filter(([key]) => h.analysis?.[key]).map(([key, label]) => (
                    <p key={key}>{label} · {h.analysis?.[key]}</p>
                  ))}
                </details>}
              </div>
            )}
            <div className="whitespace-pre-wrap">
              {h.action === "save" ? roomName(h.note) : h.note}
            </div>
          </div>
        ))}
      </details>
    </article>
  );
}
export function Office({
  filter,
  data,
  m,
  id,
}: {
  filter:import("@/lib/market-scout").Filters & {collection?:string;lookup?:string;originFilter?:string};
  data: Space;
  m: string;
  id?: string;
}) {
  const {
    user,
    tasks,
    offices: [o],
  } = data;
  const active = tasks.filter((t) => t.stage < 4);
  const edit = manages(user);
  const detail = user.permissions.includes("finance.read");
  const tools = user.permissions.includes("tools.use");
  if(m==="finance" && !detail) return <p className="panel">Bạn chưa được cấp quyền xem sổ tài chính.</p>;
  const current = id === undefined
    ? active[0] ?? tasks[0]
    : tasks.find((t) => t.id === id);
  if (m === "director" && id !== undefined && !current)
    return (
      <section className="panel stack">
        <p role="alert">Không tìm thấy nhiệm vụ trong văn phòng này.</p>
        <Link href="?m=director">Về danh sách nhiệm vụ</Link>
      </section>
    );
  const used = active.length + data.directedCount;
  const waiting = data.goals.filter(g=>g.state==="plan"||g.state==="review");
  const underway = data.goals.filter(g=>g.state==="running");
  const left = o.task_limit === null ? null : Math.max(0, o.task_limit - used);
  const quota = (
    <section className="panel stack">
      <h3>Hạn mức tài nguyên</h3>
      <p>
        {used} nhiệm vụ đang mở ·{" "}
        {o.task_limit === null ? "Chưa đặt giới hạn" : "Tối đa " + o.task_limit}
      </p>
      {!!o.task_limit && <progress value={used} max={o.task_limit} />}
      {left !== null && <p className={left <= (o.task_limit ?? 0)*0.2 ? "warning" : ""}>
        {left === 0 ? "Đã hết hạn mức" : (left <= (o.task_limit ?? 0)*0.2 ? "Sắp hết · " : "") + "Còn " + left + " nhiệm vụ"}
      </p>}
      <small>Chưa đo mức tiêu thụ AI</small>
    </section>
  );
  function list(items: Task[], plans: Objective[] = []) {
    return (
      <section className="panel">
        <h3>Nhiệm vụ ({items.length + plans.length})</h3>
        {!items.length && !plans.length && <p>Chưa có nhiệm vụ ở đây.</p>}
        {plans.map(g=>(
          <Link key={g.id} className="line justify-between" href={"?m=director#goal-"+g.id}>
            <span>{g.title}<small className="block">{states[g.state]}</small></span>
            <ArrowRight />
          </Link>
        ))}
        {items.map((t) => (
          <Link
            className="line justify-between"
            key={t.id}
            href={"?m=director&id=" + t.id}
          >
            <span>
              {t.title}
              <small className="block">
                {t.paused ? "Tạm dừng · " : ""}
                {stages[t.stage]}
              </small>
            </span>
            <ArrowRight />
          </Link>
        ))}
      </section>
    );
  }
  const open = (
    <Link className="primary" href="?m=director">
      Mở Giám đốc AI <ArrowRight />
    </Link>
  );
  if (m === "home")
    return <><Overview reviewing={waiting.length} working={underway.length} scope={o.id} tasks={tasks} edit={edit} full={left === 0} />{quota}{edit && tools && detail && <MarketScout data={data} home/>}</>;
  if (m === "tasks")
    return <>
      {open}
      <ReviewList tasks={tasks} goals={waiting} />
      <section id="running"><h3>Đang xử lý</h3>{list(queues(tasks).running,underway)}</section>
      {data.goals.some(g=>["ready","failed","cancelled"].includes(g.state)) &&
        <section><h3>Các kế hoạch khác</h3>{list([],data.goals.filter(g=>["ready","failed","cancelled"].includes(g.state)))}</section>}
      <section><h3>Tạm dừng</h3>{list(active.filter(t => t.paused),data.goals.filter(g=>g.state==="paused"))}</section>
      <section><h3>Hoàn thành</h3>{list(tasks.filter(t => t.stage >= 4),data.goals.filter(g=>g.state==="done"))}</section>
      <AssignedWork data={data}/>
      <WorkQueue tasks={tasks} />
      <section className="panel"><h3>Quy trình bán hàng</h3><Flow stage={-1} /></section>
    </>;
  if (m === "staff")
    return (
      <div className="stack">
        <People tasks={tasks} />
        {open}
      </div>
    );
  if (m === "settings")
    return (
      <div className="stack">
        <div className="panel">
          <h3>{o.name}</h3>
          <p>
            {user.email} · {roleLabels[user.role]}
          </p>
          <Link href="/storefront#plans">Xem các gói dự kiến</Link>
        </div>
        <Memberships data={data}/>
        <Sessions />
        {quota}
      </div>
    );
  if (m === "director")
    return (
      <div className="stack">
        {edit && tools && detail && filter.intent && <MarketScout data={data} filter={filter}/>}
        {edit && <Objectives scope={o.id} goals={data.goals} user={user} full={left===0} />}
        <MorningReport tasks={tasks} />
        {edit && <Daily tasks={tasks} />}
        <EveningReport tasks={tasks} />
        <RoomPerformance tasks={tasks} />
        <WorkQueue tasks={tasks} />
        {detail && <OfficeFinance scope={o.id} tasks={tasks} />}
        <BusinessReport tasks={tasks} />
        <div className="columns">
        <div className="stack">
          {edit && (
            <form className="panel stack" action={task}>
              <input type="hidden" name="scope" value={o.id}/>
              <label>
                Giao nhiệm vụ
                <textarea
                  required
                  name="note"
                  maxLength={500}
                  placeholder="Ví dụ, tìm tai nghe dưới 500.000 đồng để bán trên Shopee"
                />
              </label>
              <div className="row flex-wrap">
                <p className="mr-auto">
                  Tạo nhiệm vụ rồi chọn nguồn để tìm hàng
                </p>
                <PrimaryButton name="op" value="create">
                  <Plus />
                  Tạo nhiệm vụ
                </PrimaryButton>
              </div>
            </form>
          )}
          {current ? (
            <Review
              key={current.id + current.version}
              allowQuotes={user.permissions.includes("finance.write")}
              t={current}
              edit={edit}
            />
          ) : (
            <div className="panel">
              <h3>Quy trình chờ nhiệm vụ</h3>
              <Flow stage={-1} />
            </div>
          )}
          {list(tasks)}
        </div>
        <div className="stack">
          {quota}
          <Team />
        </div>
        </div>
      </div>
    );
  const evidence = edit && tools && detail && <Observations data={data} m={m} filter={filter} />;
  if (m === "source") {
    const t = id ? tasks.find((t) => t.id === id) : undefined;
    return (
      <div className="stack">
        {edit && (!id || (t?.stage === 0 && !t.paused)) && (
          <Hunt scope={o.id} tools={tools} t={t} connected={paired(o.id)} />
        )}
        {evidence}
        {edit && id && <Link href="?m=source">Tìm cho nhiệm vụ mới →</Link>}
        <Room grants={user.permissions} m={m} id={id} tasks={tasks} edit={edit} />
      </div>
    );
  }
  if (m==="market" || m==="analysis") return <div className="stack">{m==="market" && edit && tools && detail && <MarketScout data={data} filter={filter}/>}{evidence}<Room grants={user.permissions} m={m} id={id} tasks={tasks} edit={edit}/></div>;
  if (Object.hasOwn(rooms, m))
    return <Room grants={user.permissions} m={m} id={id} tasks={tasks} edit={edit && (m!=="finance" || user.permissions.includes("finance.write"))} />;
  return (
    <div className="cards">
      {evidence}
      <MarketCheck edit={edit && tools} />
      <OllamaCheck edit={edit && tools} />
      {[
        ["Shopee Affiliate", "https://affiliate.shopee.vn/"],
        ["Lazada", "https://www.lazada.vn/"],
        ["TikTok Shop", "https://shop.tiktok.com/"],
      ].map(([label, url]) => (
        <section key={label} className="panel stack">
          <small>
            {label === "Shopee Affiliate" && paired(o.id)
              ? "Đã cấu hình · Chưa kiểm tra API"
              : label === "Lazada" ? "Trang chính thức · Chưa kết nối tài khoản" : "Chưa kết nối"}
          </small>
          <h3>{label}</h3>
          <p>Đăng nhập trên sàn chưa cấp quyền dữ liệu cho Studio.</p>
          <a href={url} target="_blank" rel="noreferrer">
            Mở trang chính thức ↗
          </a>
        </section>
      ))}
    </div>
  );
}
