"use client";

import { PostMetrics } from "./post-metrics";
import { useState, useTransition } from "react";
import { planPost } from "@/lib/actions";
import { publicationList, type ContentVersion } from "@/lib/daily-content";
import type { ContentContext } from "./daily-content";

const labels = { scheduled: "Đã lên lịch", done: "Đã đăng", cancelled: "Đã hủy" };

export function Publications({ library, context, editable }: {
  library: ContentVersion[]; context: ContentContext; editable: boolean;
}) {
  const [busy, start] = useTransition();
  const [message, setMessage] = useState("");
  const entries = publicationList(library);
  const available = library.map((item, index) => ({ item, index }))
    .filter(({ item }) => item.status === "approved" && item.publication?.status !== "done");
  function update(index: number, command: keyof typeof labels, fields?: FormData) {
    setMessage("");
    start(async () => {
      const error = await planPost({ ...context, index, command,
        day: fields?.get("day"), time: fields?.get("time") });
      setMessage(error || labels[command] + " · " + library[index].draft.headline);
    });
  }
  if (!entries.length && (!editable || !available.length)) return null;
  return (
    <section className="stack">
      <h3>Lịch đăng bài · Giờ Việt Nam</h3>
      <p>Theo dõi thủ công. Hệ thống không đăng bài. Kênh theo phiên bản đã duyệt.</p>
      {entries.map(({ item, index }) => {
        const plan = item.publication!;
        return (
          <div key={index} className="entry stack">
            <strong>{plan.day} · {plan.time} · {item.campaign.channel} · {labels[plan.status]}</strong>
            <span>{item.draft.headline} · {item.campaign.name} · Bản {item.number} ngày {item.date}</span>
            {plan.status === "done" && <PostMetrics context={context} index={index} saved={item.metrics} editable={editable} />}
            {editable && plan.status === "scheduled" && (
              <div className="row flex-wrap">
                <button type="button" className="outlineBtn" disabled={busy}
                  onClick={() => update(index, "done")}>Đánh dấu đã đăng</button>
                <button type="button" className="outlineBtn" disabled={busy}
                  onClick={() => update(index, "cancelled")}>Hủy lịch đăng</button>
              </div>
            )}
          </div>
        );
      })}
      <span role="status">{busy ? "Đang cập nhật lịch…" : message}</span>
      {editable && available.map(({ item, index }) => (
        <details key={index}>
          <summary>{item.publication?.status === "scheduled" ? "Đổi lịch" : "Lên lịch"} · {item.campaign.channel} · {item.draft.headline} · Bản {item.number} ngày {item.date}</summary>
          <form className="stack" onSubmit={event => {
            event.preventDefault();
            update(index, "scheduled", new FormData(event.currentTarget));
          }}>
            <small>{item.campaign.name} · Từ {item.date} đến {item.campaign.end}</small>
            <label>Ngày đăng<input required type="date" name="day" min={item.date}
              max={item.campaign.end} defaultValue={item.publication?.day ?? item.date} /></label>
            <label>Giờ đăng<input required type="time" name="time" defaultValue={item.publication?.time} /></label>
            <button className="primary" disabled={busy}>Lưu lịch đăng</button>
          </form>
        </details>
      ))}
    </section>
  );
}
