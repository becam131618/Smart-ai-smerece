import { SourceBrief } from "./SourceBrief";
import { sourceHealth } from "./sourceFreshness";
import { DayPlan } from "./DayPlan";
import { Portrait } from "./Overview";
import { DeskReview } from "./DeskReview";
import { AgentEditor } from "./AgentEditor";
import { alerts, reviewInfo } from "./operations";
import type { Props } from "./model";
import { useState } from "react";
import {
  Sparkles,
  ChevronRight,
  CalendarClock,
  ContactRound,
  ClipboardCheck,
  FileText,
} from "lucide-react";
import { agenda, opportunities, type Opportunity } from "./morning";
import { StaffPanel, GrowthPanel } from "./DeskPanels";
import type { Watch, dailyPicks } from "./watch";
import { type Groups, type spotlight } from "./priorities";
import { Photo } from "./Photo";
import { money } from "./services";
import type { Data } from "./model";

export function ControlDesk({
  dailyWatch,
  readingSources,
  data,
  save,
  groups,
  now,
  go,
  offer,
  view,
  watch,
  picks,
  started,
  start,
  status,
}: {
  dailyWatch?: Watch;
  readingSources: boolean;
  data: Data;
  save: Props["save"];
  groups: Groups;
  now: number;
  go: (page: number, id?: string, code?: string) => void;
  offer: ReturnType<typeof spotlight>;
  view: (url: string) => void;
  watch?: Watch;
  picks?: ReturnType<typeof dailyPicks>;
  started: boolean;
  start: (b: boolean) => void;
  status: string;
}) {
  const [all, expand] = useState(false);
  const [person, pick] = useState<number>();
  const [review, inspect] = useState<string>();

  const [activeTab, select] = useState(0);
  const tab = started ? 0 : activeTab;
  function switchTab(index: number) {
    select(index);
    start(false);
    requestAnimationFrame(() =>
      document.querySelector(".control-desk")?.scrollIntoView(),
    );
  }
  const { list, staff } = agenda(data, groups, now);
  const { ranked, changes } = opportunities(data, watch, picks, now);
  const attention = watch
    ? sourceHealth(watch, now).filter((s) => s.attention).length
    : 0;
  const best =
    ranked[0] ??
    (offer
      ? { p: offer.item.p, reason: offer.reason, stock: false }
      : undefined);
  function open(row: Pick<Opportunity, "stock" | "p">) {
    if (row.stock) go(1, undefined, row.p.code);
    else view(row.p.url);
  }
  const warnings = alerts(data, now);
  const ready = list.filter(
    (row) =>
      row.page === 1 &&
      row.label === "Duyệt kết quả" &&
      reviewInfo(data, row.id),
  );
  function visit(row: (typeof list)[number]) {
    if (row.page === 1 && reviewInfo(data, row.id)) inspect(row.id);
    else go(row.page, row.id);
  }
  const urgent = list.find((row) => row.rank < 3);
  const focus = urgent ?? (warnings.length ? undefined : list[0]);
  const active = data.agents.filter((a) => a.active).length;
  const shown = all ? list : list.slice(0, 3);
  return (
    <section className="control-desk mb-3">
      <div className="row">
        <h2 className="flex items-center gap-2">
          <Sparkles />
          Điều hành hôm nay
        </h2>
        <b className="accent">
          {new Date(now).toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
          })}
        </b>
      </div>
      <small>{status} · Gợi ý theo quy tắc</small>
      {(attention > 0 || started) && (
        <button
          className="accent w-full min-h-11"
          onClick={() =>
            document.getElementById("watch-sources")?.scrollIntoView()
          }
        >
          {attention
            ? attention + " nguồn cần kiểm tra"
            : watch
              ? "Xem độ mới của số bán"
              : "Mở theo dõi nguồn hàng"}{" "}
          <ChevronRight />
        </button>
      )}
      <div className="desk-start">
        <button
          className="primary grow"
          aria-expanded={started}
          onClick={() => {
            requestAnimationFrame(() =>
              document.querySelector(".control-desk")?.scrollIntoView(),
            );
            select(0);
            start(!started);
          }}
        >
          {started ? "Thu gọn kế hoạch" : "Bắt đầu ngày làm việc"}
          <ChevronRight />
        </button>
        {ready.length > 0 && (
          <button className="accent" onClick={() => inspect(ready[0].id)}>
            Duyệt ({ready.length})
          </button>
        )}
      </div>
      {!readingSources && (
        <SourceBrief
          data={data}
          save={save}
          now={now}
          watch={dailyWatch}
          go={go}
        />
      )}
      {started && tab === 0 && (focus || warnings.length > 0) && (
        <div className="desk-next">
          <small>Việc tiếp theo · {active}/7 nhân viên sẵn sàng</small>
          <button
            className="desk-task"
            onClick={() => (focus ? visit(focus) : switchTab(3))}
          >
            <span className="grow min-w-0">
              <b>{focus?.label ?? warnings[0]?.label}</b>
              <small>{focus?.detail ?? warnings[0]?.detail}</small>
            </span>
            <ChevronRight />
          </button>
        </div>
      )}
      <div className="desk-tabs">
        {["Ưu tiên", "Nhân viên", "Xu hướng", "Cảnh báo"].map((label, i) => (
          <button
            key={label}
            aria-pressed={tab === i}
            onClick={() => switchTab(i)}
          >
            <b>
              {[list.length, active + "/7", ranked.length, warnings.length][i]}
            </b>
            {label}
          </button>
        ))}
      </div>
      {changes > 0 && (
        <button
          className="accent w-full"
          onClick={() =>
            document
              .querySelector(".stock-review")
              ?.scrollIntoView({ block: "start" })
          }
        >
          Đối chiếu {changes} sản phẩm trong kho <ChevronRight />
        </button>
      )}
      {tab === 3 ? (
        <div className="desk-alerts">
          {!warnings.length && (
            <p className="py-2">
              {data.orders.length
                ? "Chưa có cảnh báo cần xử lý."
                : "Chưa có đơn để đối soát."}
            </p>
          )}
          {!data.agents[6].active && (
            <small>Nhân viên phân tích đang tạm dừng gợi ý.</small>
          )}
          {warnings.map((w) => (
            <button
              key={w.target}
              className="desk-task"
              onClick={() => go(10, w.target)}
            >
              <span className="grow min-w-0">
                <b>{w.label}</b>
                <small>{w.detail}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
          <button className="accent w-full" onClick={() => go(10)}>
            Xem toàn bộ báo cáo →
          </button>
        </div>
      ) : tab === 1 ? (
        <>
          <small className="mb-2">
            Chạm vào nhân viên để xem lịch sử và quản lý quyền nhận việc.
          </small>
          <div className="desk-roster">
            {data.agents.map((a, i) => (
              <button
                key={i}
                onClick={() => pick(i)}
                title={"Quản lý " + a.name}
              >
                <span className="size-9">
                  <Portrait i={i} />
                </span>
                <b>{a.name}</b>
                <small>
                  {!a.active
                    ? "Tạm dừng"
                    : staff.find((s) => s.i === i)?.rows.length
                      ? "Có việc"
                      : "Sẵn sàng"}
                </small>
              </button>
            ))}
          </div>
          <StaffPanel
            staff={staff}
            open={(id) => go(1, id)}
            review={(id) => inspect(id)}
            ready={ready.map((r) => r.id)}
          />
        </>
      ) : tab === 2 ? (
        <GrowthPanel ranked={ranked} open={open} />
      ) : started ? (
        <DayPlan
          watch={watch}
          data={data}
          groups={groups}
          now={now}
          ranked={ranked}
          go={go}
          showGrowth={() => switchTab(2)}
          review={
            ready.length
              ? {
                  count: ready.length,
                  detail: ready[0].detail,
                  open: () => inspect(ready[0].id),
                }
              : undefined
          }
        />
      ) : (
        <>
          {list.length === 0 && (
            <p className="my-2">Chưa có lịch, hẹn hoặc kết quả cần xử lý.</p>
          )}
          {shown.map((row) => {
            const Icon =
              row.page === 8
                ? ContactRound
                : row.page === 6
                  ? CalendarClock
                  : row.page === 4
                    ? FileText
                    : ClipboardCheck;
            return (
              <button
                className="desk-task"
                key={row.page + "-" + row.id}
                onClick={() => go(row.page, row.id)}
              >
                <Icon />
                <span className="min-w-0 grow">
                  <b>{row.label}</b>
                  <small className="truncate">{row.detail}</small>
                </span>
                <ChevronRight />
              </button>
            );
          })}
          {list.length > 3 && (
            <button
              className="accent w-full"
              aria-expanded={all}
              onClick={() => expand(!all)}
            >
              {all
                ? "Thu gọn ưu tiên"
                : "Xem thêm " + (list.length - 3) + " việc"}
            </button>
          )}
          {best ? (
            <button className="desk-pick" onClick={() => open(best)}>
              <Photo p={best.p} compact />
              <span className="min-w-0 grow">
                <small className="accent">
                  {best.stock
                    ? "Trong kho · Mở phân công"
                    : "Sản phẩm đáng xem"}
                </small>
                <b>
                  {best.p.name} · {money(best.p)}
                </b>
                <small>{best.reason}</small>
              </span>
              <ChevronRight />
            </button>
          ) : (
            <button className="desk-pick" onClick={() => go(2)}>
              <Sparkles />
              Tìm sản phẩm ngoài kho <ChevronRight />
            </button>
          )}
        </>
      )}
      {review && (
        <DeskReview
          go={go}
          data={data}
          save={save}
          id={review}
          close={() => inspect(undefined)}
          open={() => go(1, review)}
        />
      )}
      {person !== undefined && (
        <AgentEditor data={data} save={save} person={person} pick={pick} />
      )}
    </section>
  );
}
