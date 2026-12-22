import { ScheduleReview } from "./ScheduleReview";
import { scheduleIssue } from "./scheduleCheck";
import { currentPost } from "./schedule";
import type { Visit } from "./DraftActions";
import { Photo } from "./Photo";
import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Play,
  Trash2,
} from "lucide-react";
import { channels, type Props, type Post } from "./model";
import { available, localTime, plan, simulate, state } from "./schedule";
import { renderDraft } from "./content";
type Options = Props & {
  sourceCode?: string;
  now: number;
  go: Visit;
  auto: boolean;
  toggleAuto: (value: boolean) => void;
};
const display = (ts: number) =>
  new Date(ts).toLocaleString("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  });
export function Planner({ sourceCode, data, save, now, go, target }: Options) {
  const [editing, select] = useState<Post>(),
    [day, filter] = useState(""),
    [channel, limit] = useState(""),
    [week, move] = useState(0);
  const edit = data.posts.find(
    (p) => p.id === editing?.id && p.completed === undefined,
  );
  const valid = data.drafts.filter((d) => available(data, d));
  const items = data.posts
    .filter((p) => !channel || p.channel === channel)
    .sort((a, b) => a.at - b.at);
  const list = items.filter((p) => !day || localTime(p.at).startsWith(day));
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() + week * 7 + i);
    return d;
  });
  function shift(n: number) {
    move(n);
    filter("");
  }
  return (
    <div className="space-y-4">
      <a
        href="#duyet-lich"
        className="accent flex items-center justify-center min-h-11"
      >
        Trung tâm duyệt lịch →
      </a>
      <section>
        <div className="row">
          <h2 className="flex gap-2 items-center">
            <CalendarDays /> {edit ? "Sửa lịch" : "Lập lịch mới"}
          </h2>
          <span className="tag s2">Mô phỏng</span>
        </div>
        <p className="mt-2">
          Chỉ dùng bài viết, quảng cáo và kịch bản đã duyệt. Giờ theo thiết bị.
          Không đăng lên mạng xã hội.
        </p>
        {valid.length ? (
          <form
            key={edit?.id ?? "new"}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const d = valid.find((x) => x.id === f.get("draft"));
              const at = new Date(String(f.get("at"))).getTime();
              if (!d) return;
              try {
                const posts = plan(
                  data,
                  d,
                  f.getAll("channel") as Post["channel"][],
                  at,
                  edit?.id,
                );
                save({ posts });
                select(undefined);
                limit("");
                shift(0);
              } catch (err) {
                alert((err as Error).message);
              }
            }}
          >
            <label>
              Nội dung
              <select name="draft" required defaultValue={edit?.source.id}>
                <option value="">Chọn bản đã duyệt</option>
                {valid.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} · {d.format} · {d.body.slice(0, 38)}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>Kênh mô phỏng</legend>
              <div className="grid grid-cols-2 sm:grid-cols-4">
                {channels.map((c) => (
                  <label key={c}>
                    <input
                      name="channel"
                      type="checkbox"
                      value={c}
                      defaultChecked={edit?.channel === c}
                    />{" "}
                    {c}
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              Ngày và giờ
              <input
                required
                name="at"
                type="datetime-local"
                max="9999-12-31T23:59"
                defaultValue={localTime(edit?.at ?? now)}
              />
            </label>
            <small>
              Giờ hiện tại hoặc đã qua sẽ đến hạn ngay khi duyệt. Sửa lịch cần
              duyệt lại.
            </small>
            <div className="row mt-3">
              <button className="primary">
                {edit ? "Lưu thay đổi" : "Tạo lịch"}
              </button>
              {edit && (
                <button type="button" onClick={() => select(undefined)}>
                  Hủy sửa
                </button>
              )}
            </div>
          </form>
        ) : (
          <button className="accent" onClick={() => go(4)}>
            Mở Xưởng nội dung để duyệt bài →
          </button>
        )}
      </section>
      <ScheduleReview
        sourceCode={sourceCode}
        data={data}
        save={save}
        now={now}
      />
      <section>
        <div className="row">
          <button title="Tuần trước" onClick={() => shift(week - 1)}>
            <ChevronLeft />
          </button>
          <button onClick={() => shift(0)}>
            {days[0].toLocaleDateString("vi-VN")} –{" "}
            {days[6].toLocaleDateString("vi-VN")}
          </button>
          <button title="Tuần sau" onClick={() => shift(week + 1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 my-3">
          {days.map((date) => {
            const key = localTime(date.getTime()).slice(0, 10);
            return (
              <button
                className={"calendar-day " + (day === key ? "picked" : "")}
                key={key}
                onClick={() => filter(day === key ? "" : key)}
              >
                <small>
                  {["CN", "T2", "T3", "T4", "T5", "T6", "T7"][date.getDay()]}
                </small>
                <b>{date.getDate()}</b>
                <small>
                  {items.filter((p) => localTime(p.at).startsWith(key)).length}{" "}
                  bài
                </small>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <input
            aria-label="Lọc ngày"
            type="date"
            value={day}
            onChange={(e) => filter(e.target.value)}
          />
          <select
            aria-label="Lọc kênh"
            value={channel}
            onChange={(e) => limit(e.target.value)}
          >
            <option value="">Mọi kênh</option>
            {channels.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="row mt-3">
          <button
            onClick={() => {
              limit("");
              shift(0);
            }}
          >
            Tất cả ({data.posts.length})
          </button>
          <button className="accent" onClick={() => go(9)}>
            Tự động hóa →
          </button>
        </div>
        {!list.length && <p>Chưa có bài trong danh sách này.</p>}
        {list.map((p) => {
          const status = state(data, p, now);
          const warning = scheduleIssue(data, p, now);
          const done = p.completed !== undefined;
          return (
            <article
              id={target === p.id ? "focus-post" : undefined}
              className="py-4 border-t border-slate-400/20"
              key={p.id}
            >
              <div className="row">
                <b>
                  {p.channel} · {display(p.at)}
                </b>
                <span
                  className={
                    "tag " +
                    (done ? "s2" : status === "Đã lên lịch" ? "s1" : "s0")
                  }
                >
                  {status}
                </span>
              </div>
              <Photo
                p={data.products.find(
                  (x) => x.code === p.source.code && x.name === p.source.name,
                )}
              />
              <p>
                {p.source.name} · {p.source.code} · {p.source.format}
              </p>
              {warning && <p role="alert">{warning}</p>}
              <details className="my-3">
                <summary>Xem nội dung đã chọn</summary>
                <div className="whitespace-pre-wrap">
                  {renderDraft(p.source)}
                </div>
              </details>
              <div className="flex flex-wrap gap-2 mb-2">
                {data.drafts.some(
                  (d) => d.id === p.source.id && d.code === p.source.code,
                ) && (
                  <button
                    className="accent"
                    onClick={() => go(4, p.source.id, undefined, p.id)}
                  >
                    Mở bài gốc
                  </button>
                )}
                {status === "Đến hạn" && (
                  <button
                    className="primary"
                    onClick={() =>
                      save({
                        posts: simulate(data, Date.now(), "Thủ công", p.id),
                      })
                    }
                  >
                    <Play /> Chạy thử riêng bài này
                  </button>
                )}
                {!warning && p.approved && currentPost(data, p) && (
                  <button
                    className="accent"
                    onClick={() => go(7, p.source.id, undefined, p.id)}
                  >
                    Thử tư vấn từ bài này
                  </button>
                )}
              </div>
              {status === "Cần lập lại" && (
                <p>
                  Bản gốc hoặc thông tin kho đã đổi. Chọn Sửa để gắn lại bản đã
                  duyệt.
                </p>
              )}
              <div className="row">
                {!done &&
                  status !== "Cần lập lại" &&
                  (!warning || p.approved) && (
                    <button
                      className="accent"
                      onClick={() =>
                        save({
                          posts: data.posts.map((x) =>
                            x.id === p.id ? { ...p, approved: !p.approved } : x,
                          ),
                        })
                      }
                    >
                      {p.approved ? "Hủy duyệt lịch" : "Duyệt lịch"}
                    </button>
                  )}
                {!done && valid.length > 0 && (
                  <button
                    onClick={() => {
                      select(p);
                      window.scrollTo(0, 0);
                    }}
                  >
                    Sửa
                  </button>
                )}
                <button
                  title="Xóa lịch"
                  onClick={() => {
                    if (confirm("Xóa lịch và kết quả mô phỏng của bài này?")) {
                      if (edit?.id === p.id) select(undefined);
                      save({ posts: data.posts.filter((x) => x.id !== p.id) });
                    }
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
export function Automation({ data, save, now, auto, toggleAuto, go }: Options) {
  const count = (s: string) =>
    data.posts.filter((p) => state(data, p, now) === s).length;
  const due = count("Đến hạn");
  const history = data.posts
    .filter((p) => p.completed !== undefined)
    .sort((a, b) => b.completed! - a.completed!);
  return (
    <div className="space-y-4">
      <section>
        <div className="row">
          <h2>Mô phỏng đăng bài</h2>
          <span className="tag s2">{auto ? "Đang bật" : "Đang tắt"}</span>
        </div>
        <p className="my-3">
          Chỉ ghi kết quả trên thiết bị. Khi bật, ứng dụng kiểm tra lịch đã
          duyệt mỗi 10 giây khi trang đang hiển thị. Tải lại trang sẽ tắt chế độ
          này.
        </p>
        <div className="rounded-xl bg-teal-500/10 p-4 my-4">
          {[
            "Chờ duyệt",
            "Đã lên lịch",
            "Đến hạn",
            "Cần lập lại",
            "Cần kiểm tra nguồn",
          ].map((s) => (
            <div key={s} className="row py-1">
              <span>{s}</span>
              <b>{count(s)}</b>
            </div>
          ))}
        </div>
        <button className="primary" onClick={() => toggleAuto(!auto)}>
          {auto ? "Tắt tự chạy" : "Bật tự chạy"}
        </button>
        {due > 0 && (
          <button
            className="accent my-2"
            onClick={() =>
              save({ posts: simulate(data, Date.now(), "Thủ công") })
            }
          >
            <Play /> Chạy thử {due} bài đến hạn
          </button>
        )}
        <button className="accent mt-2" onClick={() => go(6)}>
          Quản lý lịch →
        </button>
      </section>
      <section>
        <h2>Nhật ký mô phỏng ({history.length})</h2>
        {!history.length && <p>Chưa chạy bài nào.</p>}
        {history.map((p) => (
          <article className="py-3" key={p.id}>
            <Photo
              p={data.products.find(
                (x) => x.code === p.source.code && x.name === p.source.name,
              )}
            />
            <b>
              {p.channel} · {p.source.name}
            </b>
            <p>
              {p.mode} · {display(p.completed!)}
            </p>
            <small>Dự kiến {display(p.at)} · Không đăng thật</small>
          </article>
        ))}
      </section>
    </div>
  );
}
