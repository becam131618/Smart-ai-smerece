import { DraftCampaign } from "./DraftCampaign";
import {
  changedSourceDraft,
  resumePost,
  resumeIssue,
  suggestTime,
} from "./resumePost";
import { linkedCustomers } from "./care";
import { useState } from "react";
import { CalendarDays, MessagesSquare, ChevronRight } from "lucide-react";
import { type Draft, type Post, type Props, channels } from "./model";
import { available, localTime, state } from "./schedule";
import {
  channelFor,
  consultation,
  relatedPosts,
  scheduleDraft,
} from "./distribution";
import { slot } from "./campaign";

export type Visit = (
  page: number,
  id?: string,
  code?: string,
  originId?: string,
) => void;

export function DraftActions({
  data,
  save,
  draft,
  go,
}: Props & { draft: Draft; go: Visit }) {
  const [open, toggle] = useState(false);
  const posts = relatedPosts(data, draft);
  const canPlan = available(data, draft);
  const canChat = !!consultation(data, draft.id);
  if (!draft.campaign && !canPlan && !canChat && !posts.length) return null;
  const now = Date.now();
  const clients = canChat ? linkedCustomers(data.customers, draft) : [];
  return (
    <div className="draft-actions">
      <DraftCampaign data={data} draft={draft} save={save} go={go} />
      {canPlan &&
        posts
          .filter((p) => changedSourceDraft(data, p) === draft)
          .map((post) => (
            <ResumeSchedule
              key={post.id}
              post={post}
              data={data}
              save={save}
              go={go}
              now={now}
            />
          ))}
      {canPlan && (
        <button
          className="accent"
          aria-expanded={open}
          onClick={() => {
            toggle(!open);
          }}
        >
          <CalendarDays /> {open ? "Đóng đặt lịch" : "Đặt lịch mô phỏng"}
        </button>
      )}
      {open && canPlan && (
        <ScheduleForm data={data} draft={draft} save={save} go={go} />
      )}
      {posts.map((p) => (
        <button
          key={p.id}
          className="item"
          onClick={() => go(6, p.id, undefined, draft.id)}
        >
          <div className="grow">
            <b>
              {p.channel} · {state(data, p, now)}
            </b>
            <small>{new Date(p.at).toLocaleString("vi-VN")}</small>
          </div>
          <ChevronRight />
        </button>
      ))}
      {clients.length > 0 && (
        <details className="my-3">
          <summary>
            Hồ sơ từ bài này ({clients.length}) ·{" "}
            {clients.filter((row) => row.due).length} đến hẹn
          </summary>
          <small>
            Hồ sơ tư vấn mô phỏng, sắp theo ngày hẹn. Mở để tiếp tục theo nhu
            cầu hiện tại.
          </small>
          {clients.map(({ customer: c, due }) => (
            <button
              key={c.id}
              className="item w-full"
              onClick={() => go(7, undefined, c.id, draft.id)}
            >
              <span className="grow min-w-0 text-left">
                <b>{c.name}</b>
                <small>
                  {c.phase} · {due ? "Đến hẹn · " : ""}
                  {c.follow || "Chưa hẹn"}
                </small>
                <small>{c.interest}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </details>
      )}
      {canChat && (
        <button
          className="accent"
          onClick={() => go(7, draft.id, undefined, draft.id)}
        >
          <MessagesSquare /> Thử tư vấn từ bài này
        </button>
      )}
    </div>
  );
}

export function ScheduleForm({
  data,
  draft,
  save,
  go,
}: Props & { draft: Draft; go: Visit }) {
  const [error, tell] = useState("");
  const now = Date.now();
  const suggested = slot(draft);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        try {
          const planned = scheduleDraft(
            data,
            draft,
            f.get("channel") as Post["channel"],
            new Date(String(f.get("at"))).getTime(),
          );
          save({ posts: planned });
          go(6, planned[0].id, undefined, draft.id);
        } catch (e) {
          tell((e as Error).message);
        }
      }}
    >
      <b>
        {draft.code} · {draft.format}
      </b>
      <label>
        Kênh mô phỏng
        <select
          name="channel"
          defaultValue={suggested?.channel ?? channelFor(draft)}
        >
          {channels.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Ngày và giờ trên thiết bị
        <input
          type="datetime-local"
          name="at"
          required
          max="9999-12-31T23:59"
          defaultValue={localTime(
            suggested && suggested.at > now ? suggested.at : now + 3600000,
          )}
        />
      </label>
      <small>
        Cần duyệt lịch riêng. Giờ đã qua sẽ đến hạn ngay sau khi duyệt. Không
        đăng thật.
      </small>
      {error && <p role="alert">{error}</p>}
      <button className="primary w-full">Tạo lịch chờ duyệt</button>
    </form>
  );
}

function ResumeSchedule({
  post,
  data,
  save,
  go,
  now,
}: Props & { post: Post; go: Visit; now: number }) {
  const [chosen, choose] = useState<string>();
  const [problem, report] = useState("");
  const overdue = post.at <= now;
  const [suggestion] = useState(() =>
    overdue ? suggestTime(data, post, now) : undefined,
  );
  const change = overdue || chosen !== undefined;
  const value = chosen ?? (suggestion ? localTime(suggestion) : "");
  const at = change ? new Date(value).getTime() : post.at;
  const issue = resumeIssue(
    data,
    post,
    now,
    change
      ? Math.floor(now / 60000) * 60000 + 60000
      : Math.min(post.at, Math.floor(now / 60000) * 60000 + 60000),
  );
  function suggest() {
    const next = suggestTime(data, post, Date.now());

    choose(next ? localTime(next) : "");
    report(next ? "" : "Không còn giờ trống trước khi ưu đãi hết hạn.");
  }
  return (
    <div className="team-result grid min-w-0 gap-2 mb-3">
      <b>
        {post.channel} · {new Date(post.at).toLocaleString("vi-VN")}
      </b>
      {issue ? (
        <>
          <small>{issue}</small>
          <button
            className="primary"
            onClick={() => go(6, post.id, post.source.code, post.source.id)}
          >
            Mở lịch để kiểm tra
          </button>
        </>
      ) : (
        <>
          {change ? (
            <>
              <small>
                {overdue ? "Lịch cũ đã đến hạn. " : ""}Chọn giờ trên thiết bị.
                Gợi ý ưu tiên giờ trống sau ít nhất 15 phút, sớm hơn nếu ưu đãi
                sắp hết.
              </small>
              <label className="min-w-0">
                Giờ đăng mới
                <input
                  type="datetime-local"
                  value={value}
                  onChange={(e) => {
                    choose(e.target.value);
                    report("");
                  }}
                />
              </label>
              <button className="accent" onClick={suggest}>
                Gợi ý giờ trống
              </button>
            </>
          ) : (
            <button
              className="accent"
              onClick={() => {
                choose(localTime(post.at));
                report("");
              }}
            >
              Đổi giờ đăng
            </button>
          )}
          <small>
            Thay nội dung trên lịch mô phỏng cũ. Bạn cần duyệt lịch riêng.
          </small>
          {problem && <p role="alert">{problem}</p>}
          <button
            className="primary"
            onClick={() => {
              try {
                if (change && (!Number.isFinite(at) || localTime(at) !== value))
                  throw Error("Chọn ngày và giờ hợp lệ.");
                save({ posts: resumePost(data, post, Date.now(), at) });
                go(6, post.id, undefined, post.source.id);
              } catch (e) {
                report((e as Error).message);
              }
            }}
          >
            {change ? "Lưu giờ mới và xem lại" : "Cập nhật lịch cũ và xem lại"}
          </button>
        </>
      )}
    </div>
  );
}
