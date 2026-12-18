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
  if (!canPlan && !canChat && !posts.length) return null;
  const now = Date.now();
  const clients = canChat ? linkedCustomers(data.customers, draft) : [];
  return (
    <div className="draft-actions">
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
