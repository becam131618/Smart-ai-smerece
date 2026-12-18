import {
  ArrowRight,
  CalendarClock,
  FileCheck2,
  UsersRound,
} from "lucide-react";
import { useState } from "react";
import { budgetLabel } from "./business";
import type { Props, Team } from "./model";
import { ScheduleForm, type Visit } from "./DraftActions";
import { replaceMissing, type Work } from "./teamWork";

export function TeamActivity({
  data,
  save,
  team,
  work,
  go,
}: Props & { team: Team; work: Work; go: Visit }) {
  const [schedule, open] = useState("");
  const [error, tell] = useState("");
  const { next, appointments, clients, day, slots, approved, planned } = work;
  const owner =
    next?.type === "draft" || next?.type === "replace"
      ? data.agents[3]
      : next?.type === "plan" || next?.type === "post"
        ? data.agents[4]
        : data.agents[5];
  function proceed() {
    if (!next) return;
    switch (next.type) {
      case "care":
        return go(7, undefined, next.id);
      case "post":
        return go(6, next.id);
      case "draft":
        return go(4, next.id);
      case "chat":
        return go(7, next.id);
      case "plan":
        return open(schedule === next.id ? "" : next.id);
      case "replace": {
        try {
          const patch = replaceMissing(data, team, next.id);
          save(patch);
          tell("");
          go(4, patch.drafts[0].id);
        } catch (err) {
          tell((err as Error).message);
        }
      }
    }
  }
  const expanded = next?.type === "plan" && schedule === next.id;
  return (
    <section className="team-activity">
      <h2>Tiến độ theo sản phẩm</h2>
      <div className="team-stats">
        <div>
          <FileCheck2 />
          <b>
            {approved.length}/{slots.length}
          </b>
          <small>Bài đã duyệt</small>
        </div>
        <div>
          <CalendarClock />
          <b>{planned.length}</b>
          <small>Lịch đã duyệt</small>
        </div>
        <div>
          <UsersRound />
          <b>{appointments.length}</b>
          <small>Đến hẹn</small>
        </div>
      </div>
      {next && (
        <div className="team-next">
          <small>
            Việc tiếp theo · {owner.name}
            {!owner.active && " đang tạm dừng"}
          </small>
          <b>
            {next.type === "care"
              ? next.detail + " · " + appointments[0].name
              : team.product.code + " · " + next.detail}
          </b>
          <button className="primary w-full mt-2" onClick={proceed}>
            {expanded ? "Đóng đặt lịch" : next.label}{" "}
            {!expanded && <ArrowRight />}
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
      {next?.type === "plan" && expanded && (
        <div className="draft-actions">
          <ScheduleForm
            key={next.id}
            data={data}
            draft={next.draft}
            save={save}
            go={go}
          />
        </div>
      )}
      <small className="mt-2">
        Lịch mô phỏng của các bài trong quy trình, gồm cả lịch đã chạy còn khớp
        bản gốc.
      </small>
      {clients.length > 0 ? (
        <details className="mt-2">
          <summary>Khách quan tâm ({clients.length})</summary>
          {clients.map((c) => (
            <div className="team-contact" key={c.id}>
              <b>{c.name}</b>
              <small>
                {c.phase}
                {c.budget && " · " + budgetLabel(c.budget)}
              </small>
              {c.follow && (
                <b className="accent">
                  {c.follow < day
                    ? "Quá hẹn"
                    : c.follow === day
                      ? "Hôm nay"
                      : "Hẹn"}{" "}
                  · {c.follow.split("-").reverse().join("/")}
                </b>
              )}
              <div className="flex gap-2 flex-wrap">
                <button className="accent" onClick={() => go(8, c.id)}>
                  Mở hồ sơ
                </button>
                <button
                  className="accent"
                  onClick={() => go(7, undefined, c.id)}
                >
                  Tư vấn tiếp <ArrowRight />
                </button>
              </div>
            </div>
          ))}
        </details>
      ) : (
        <small>Chưa có hồ sơ đang chăm sóc cho mã này.</small>
      )}
    </section>
  );
}
