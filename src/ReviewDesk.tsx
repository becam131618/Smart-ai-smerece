import { CampaignPanel } from "./CampaignPanel";
import { campaignDesk } from "./campaignDesk";
import { useEffect, useState } from "react";
import {
  Megaphone,
  CalendarCheck,
  ClipboardList,
  UsersRound,
  ChevronRight,
} from "lucide-react";
import { channels, roles, type Props, type Team } from "./model";
import type { Visit } from "./DraftActions";
import type { Plan } from "./director";
import { handoff, planTeam, teamState } from "./handoff";
import { today } from "./business";
import { renderDraft } from "./content";
import { scheduleIssue } from "./scheduleCheck";
import {
  approveSchedule,
  reviewQueue,
  pendingStates,
  todayWork,
} from "./reviewQueue";
import type { daily } from "./daily";

type Options = Props & {
  go: Visit;
  now: number;
  groups: ReturnType<typeof daily>;
  tab: number;
  choose: (n: number) => void;
};
export function ReviewDesk({
  data,
  go,
  save,
  now,
  groups,
  tab,
  choose,
}: Options) {
  const [channel, limit] = useState("");
  const [date, filter] = useState("");
  const [status, select] = useState("");
  const [notice, tell] = useState("");
  const [more, expand] = useState(false);
  const queue = reviewQueue(data, now);
  const work = todayWork(data, now, groups);
  const teams = data.teams.filter((t) => !teamState(data, t).complete);
  const rows = queue.filter(
    (r) =>
      (!date || today(r.post.at) === date) &&
      (!channel || r.post.channel === channel) &&
      (!status || status === r.status),
  );
  const campaigns = new Set(
    data.drafts.flatMap((d) => (d.campaign ? [d.campaign.id] : [])),
  );
  const icons = [ClipboardList, CalendarCheck, UsersRound, Megaphone];
  return (
    <section className="review-desk" aria-label="Bảng điều hành">
      <div className="row">
        <h2>Bảng điều hành</h2>
        <small>{new Date(now).toLocaleDateString("vi-VN")}</small>
      </div>
      <div className="grid grid-cols-2 min-[400px]:grid-cols-4 gap-1 mt-2">
        {["Hôm nay", "Duyệt lịch", "Bàn giao", "Chiến dịch"].map((label, i) => {
          const Icon = icons[i];
          return (
            <button
              key={label}
              aria-expanded={tab === i}
              className={tab === i ? "primary" : "accent"}
              onClick={() => {
                choose(tab === i ? -1 : i);
                tell("");
                expand(false);
              }}
            >
              <span className="flex items-center justify-center gap-1">
                <Icon size={17} />
                <b>
                  {[work.length, queue.length, teams.length, campaigns.size][i]}
                </b>
              </span>
              {label}
            </button>
          );
        })}
      </div>
      {tab === 3 && (
        <CampaignPanel data={data} rows={campaignDesk(data, now)} go={go} />
      )}
      {tab === 0 && (
        <>
          <small className="mt-3">
            Hẹn khách và lịch đến hết hôm nay, nhiệm vụ mở và bản nháp chưa
            duyệt.
          </small>
          {work.slice(0, more ? undefined : 5).map((w) => (
            <button
              key={w.page + "-" + w.id}
              className="desk-task"
              onClick={() => go(w.page, w.id)}
            >
              <span className="grow min-w-0">
                <b>{w.title}</b>
                <small>{w.detail}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
          {!work.length && <p>Không có việc đang chờ.</p>}
          {work.length > 5 && (
            <button className="accent w-full" onClick={() => expand(!more)}>
              {more ? "Thu gọn" : "Xem thêm " + (work.length - 5) + " việc"}
            </button>
          )}
        </>
      )}
      {tab === 1 && (
        <div className="grid gap-2 mt-3 min-w-0">
          <b>Trung tâm duyệt lịch · Mô phỏng</b>
          <small>Duyệt từng lịch riêng. Không đăng lên mạng xã hội.</small>
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
            <label>
              Ngày đăng
              <input
                type="date"
                value={date}
                onChange={(e) => filter(e.target.value)}
              />
            </label>
            <label>
              Kênh đăng
              <select value={channel} onChange={(e) => limit(e.target.value)}>
                <option value="">Mọi kênh</option>
                {channels.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Trạng thái lịch
            <select value={status} onChange={(e) => select(e.target.value)}>
              <option value="">Tất cả cần xử lý</option>
              {pendingStates.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <div className="row">
            <small>
              {rows.length} / {queue.length} lịch
            </small>
            <button className="accent" onClick={() => filter(today(now))}>
              Chỉ hôm nay
            </button>
            <button
              className="accent"
              onClick={() => {
                filter("");
                limit("");
                select("");
              }}
            >
              Bỏ lọc
            </button>
          </div>
          {notice && <p role="status">{notice}</p>}
          {!rows.length && (
            <p>
              {queue.length
                ? "Không có lịch khớp bộ lọc."
                : "Không có lịch cần duyệt."}
            </p>
          )}
          {rows.map(({ post: p, status: s }) => {
            const blocked = s === "Cần kiểm tra nguồn";
            const expired = p.at <= now;
            return (
              <article
                key={p.id}
                className="grid gap-2 py-3 border-t border-slate-400/25 min-w-0"
              >
                <b>
                  {p.channel} ·{" "}
                  {new Date(p.at).toLocaleString("vi-VN", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </b>
                <small>
                  {p.source.code} · {p.source.name} · {s}
                  {p.source.sample ? " · Mẫu" : ""}
                </small>
                {blocked && (
                  <p>
                    {scheduleIssue(data, p, now) ||
                      "Chưa đọc được nguồn. Hãy kiểm tra lại."}
                  </p>
                )}
                {expired && <small>Đã đến giờ. Mở lịch để chọn giờ mới.</small>}
                {s === "Chờ duyệt" && !expired && (
                  <details>
                    <summary>Xem bài và duyệt</summary>
                    <p className="whitespace-pre-wrap my-2">
                      {renderDraft(p.source)}
                    </p>
                    <button
                      className="primary w-full"
                      onClick={() => {
                        try {
                          save({ posts: approveSchedule(data, p, Date.now()) });
                          tell(
                            "Đã duyệt lịch " +
                              p.channel +
                              " · " +
                              p.source.name,
                          );
                        } catch (e) {
                          tell((e as Error).message);
                        }
                      }}
                    >
                      Duyệt lịch mô phỏng
                    </button>
                  </details>
                )}
                <button
                  className="accent"
                  onClick={() =>
                    go(6, p.id, blocked ? p.source.code : undefined)
                  }
                >
                  {blocked ? "Kiểm tra nguồn" : "Mở chi tiết lịch"}
                </button>
              </article>
            );
          })}
        </div>
      )}
      {tab === 2 && (
        <>
          <small className="mt-3">
            Quy trình 7 nhân viên theo sản phẩm · Mô phỏng cục bộ
          </small>
          {notice && <p role="status">{notice}</p>}
          {!teams.length && (
            <button className="accent w-full" onClick={() => go(1)}>
              Mở Văn phòng AI
            </button>
          )}
          {teams.map((team) => (
            <Transfer
              key={team.tasks.at(-1)}
              team={team}
              data={data}
              save={save}
              go={go}
              tell={tell}
            />
          ))}
        </>
      )}
    </section>
  );
}
function Transfer({
  team,
  data,
  save,
  go,
  tell,
}: Props & { team: Team; go: Visit; tell: (s: string) => void }) {
  const { latest, stale, label } = teamState(data, team);
  const i = latest.agent;
  const product = data.products.find((p) => p.code === team.product.code);
  const [open, toggle] = useState(false);
  const [plan, set] = useState<Plan>();
  const [error, fail] = useState("");
  const next = data.agents[i + 1];
  const paused = [data.agents[i], next].find((a) => a && !a.active);
  useEffect(() => {
    if (!open || !product || stale) return;
    let active = true;
    planTeam(product)
      .then((p) => {
        if (active) set(p);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [open, product, stale]);
  return (
    <details className="mt-3" onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>
        {team.product.code} · {team.product.name} · {i + 1}/7
      </summary>
      <small>
        {roles[i]} · {data.agents[i].name} · {label}
      </small>
      {open && (
        <div className="grid gap-2 my-2">
          <p className="team-result whitespace-pre-wrap">{latest.result}</p>
          {paused && <small>{paused.name} đang tạm dừng.</small>}
          {error && <p role="alert">{error}</p>}
          {!stale && !paused && latest.review === "Chờ duyệt" && (
            <button
              className="primary"
              disabled={!plan || plan.product !== product}
              onClick={() => {
                if (!plan) return;
                try {
                  save(handoff(data, plan, { type: "approve", id: latest.id }));
                  tell(
                    team.product.code +
                      (next
                        ? " · Đã chuyển cho " + next.name
                        : " · Đã duyệt đủ 7 bước."),
                  );
                } catch (e) {
                  fail((e as Error).message);
                }
              }}
            >
              {next ? "Duyệt và giao cho " + next.name : "Duyệt kết quả cuối"}
            </button>
          )}
          <button className="accent" onClick={() => go(1, latest.id)}>
            Xem quy trình và phản hồi
          </button>
        </div>
      )}
    </details>
  );
}
