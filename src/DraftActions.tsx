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
  const [error, tell] = useState("");
  const posts = relatedPosts(data, draft);
  const canPlan = available(data, draft);
  const canChat = !!consultation(data, draft.id);
  if (!canPlan && !canChat && !posts.length) return null;
  const now = Date.now();
  const suggested = slot(draft);
  return (
    <div className="draft-actions">
      {canPlan && (
        <button
          className="accent"
          aria-expanded={open}
          onClick={() => {
            toggle(!open);
            tell("");
          }}
        >
          <CalendarDays /> {open ? "Đóng đặt lịch" : "Đặt lịch mô phỏng"}
        </button>
      )}
      {open && canPlan && (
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
            Cần duyệt lịch riêng. Giờ đã qua sẽ đến hạn ngay sau khi duyệt.
            Không đăng thật.
          </small>
          {error && <p role="alert">{error}</p>}
          <button className="primary w-full">Tạo lịch chờ duyệt</button>
        </form>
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
