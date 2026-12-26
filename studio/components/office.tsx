import Link from "next/link";
import { ArrowRight, Check, Pause, Play, UserRound, Plus } from "lucide-react";
import { task } from "@/lib/actions";
import { actions, staff, stages } from "@/lib/catalog";
import type { Space, Task } from "@/lib/db";
const routes = ["source", "analysis", "strategy", "sales", "director"];
const step: Record<string, number> = {
  market: 0,
  source: 0,
  analysis: 1,
  strategy: 2,
  campaign: 2,
  content: 2,
  calendar: 2,
  sales: 3,
  customers: 3,
};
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
      <p>Vai trò dự kiến · Chưa kết nối AI</p>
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
function Review({ t, edit }: { t: Task; edit: boolean }) {
  const ids = (
    <>
      <input type="hidden" name="id" value={t.id} />
      <input type="hidden" name="version" value={t.version} />
    </>
  );
  let index = 0;
  return (
    <article className="panel stack">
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
      {t.paused ? (
        <p>Đang tạm dừng</p>
      ) : (
        edit &&
        t.stage < 4 && (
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
            <button name="op" value="approve" className="primary">
              {labels[t.stage]}
              <ArrowRight />
            </button>
          </form>
        )
      )}
      <details open>
        <summary>Lịch sử nhiệm vụ</summary>
        {t.history.map((h, i) => (
          <div className="entry" key={i}>
            <small>
              {h.action === "approve"
                ? stages[index++] + " · Đã xác nhận"
                : actions[h.action]}{" "}
              ·{" "}
              {new Date(h.at).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              })}
            </small>
            <div className="whitespace-pre-wrap">{h.note}</div>
          </div>
        ))}
      </details>
    </article>
  );
}
export function Office({
  data,
  m,
  id,
}: {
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
  const edit = user.role === "manager";
  const current = tasks.find((t) => t.id === id) ?? active[0] ?? tasks[0];
  const quota = (
    <section className="panel stack">
      <h3>Hạn mức tài nguyên</h3>
      <p>
        {active.length} nhiệm vụ đang mở ·{" "}
        {o.task_limit === null ? "Chưa đặt giới hạn" : "Tối đa " + o.task_limit}
      </p>
      {!!o.task_limit && <progress value={active.length} max={o.task_limit} />}
      <small>Chưa kết nối tài nguyên AI</small>
    </section>
  );
  function list(items: Task[]) {
    return (
      <section className="panel">
        <h3>Nhiệm vụ ({items.length})</h3>
        {!items.length && <p>Chưa có nhiệm vụ ở đây.</p>}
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
    return (
      <div className="stack">
        <section className="banner stack">
          <small>ĐIỀU PHỐI CÔNG VIỆC</small>
          <h2>{o.name}</h2>
          <p>
            {active.length} nhiệm vụ đang mở · {tasks.length - active.length} đã
            hoàn thành
          </p>
          {open}
        </section>
        <div className="columns">
          <div className="stack">
            <section className="panel">
              <h3>Quy trình bán hàng</h3>
              <Flow stage={-1} />
            </section>
            {list(tasks)}
          </div>
          {quota}
        </div>
      </div>
    );
  if (m === "staff")
    return (
      <div className="stack">
        <Team />
        {open}
      </div>
    );
  if (m === "settings")
    return (
      <div className="stack">
        <div className="panel">
          <h3>{o.name}</h3>
          <p>
            {user.email} · {edit ? "Quản lý" : "Chỉ xem"}
          </p>
          <Link href="/storefront#plans">Xem các gói dự kiến</Link>
        </div>
        {quota}
      </div>
    );
  if (m === "director")
    return (
      <div className="columns">
        <div className="stack">
          {edit && (
            <form className="panel stack" action={task}>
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
                <p className="mr-auto">Theo dõi thủ công · AI chưa kết nối</p>
                <button className="primary" name="op" value="create">
                  <Plus />
                  Tạo nhiệm vụ
                </button>
              </div>
            </form>
          )}
          {current ? (
            <Review
              key={current.id + current.version}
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
    );
  if (Object.hasOwn(step, m)) {
    const n = step[m];
    const items = tasks.filter((t) => t.stage === n);
    const selected = id ? tasks.find((t) => t.id === id) : items[0];
    return (
      <div className="stack">
        <div className="panel stack">
          <small>Công đoạn {n + 1} · Nghiệp vụ tự động chưa tích hợp</small>
          <p>{prompts[n]}</p>
          <Flow stage={n} id={id} />
          {open}
        </div>
        {selected && (
          <Review t={selected} edit={edit && selected.stage === n} />
        )}
        {list(items)}
      </div>
    );
  }
  return (
    <div className="panel stack">
      <h3>Chưa tích hợp</h3>
      <p>
        {m === "website"
          ? "Phòng riêng cho cấu trúc trang, danh mục và xuất bản website. Chưa có trình dựng trang."
          : m === "tools"
            ? "Shopee Affiliate, Lazada và TikTok Shop chưa kết nối."
            : "Chưa có nguồn dữ liệu tài chính."}
      </p>
      {open}
    </div>
  );
}
