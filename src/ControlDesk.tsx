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
  data,
  groups,
  now,
  go,
  offer,
  view,
  watch,
  picks,
  status,
}: {
  data: Data;
  groups: Groups;
  now: number;
  go: (page: number, id?: string, code?: string) => void;
  offer: ReturnType<typeof spotlight>;
  view: (url: string) => void;
  watch?: Watch;
  picks?: ReturnType<typeof dailyPicks>;
  status: string;
}) {
  const [all, expand] = useState(false);
  const [tab, select] = useState(0);
  const { list, staff } = agenda(data, groups, now);
  const { ranked, changes } = opportunities(data, watch, picks, now);
  const best =
    ranked[0] ??
    (offer
      ? { p: offer.item.p, reason: offer.reason, stock: false }
      : undefined);
  function open(row: Pick<Opportunity, "stock" | "p">) {
    if (row.stock) go(1, undefined, row.p.code);
    else view(row.p.url);
  }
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
      <div className="desk-tabs">
        {["Ưu tiên", "Nhân viên", "Xu hướng"].map((label, i) => (
          <button
            key={label}
            aria-pressed={tab === i}
            onClick={() => select(i)}
          >
            <b>{[list.length, staff.length, ranked.length][i]}</b>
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
      {tab === 1 ? (
        <StaffPanel staff={staff} open={(id) => go(1, id)} />
      ) : tab === 2 ? (
        <GrowthPanel ranked={ranked} open={open} />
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
    </section>
  );
}
