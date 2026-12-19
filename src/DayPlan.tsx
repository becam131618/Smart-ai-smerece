import type { Watch } from "./watch";
import {
  CalendarClock,
  FileCheck2,
  UsersRound,
  Wallet,
  Link2,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import type { Data } from "./model";
import type { Groups } from "./priorities";
import type { Opportunity } from "./morning";
import { daySummary } from "./daySummary";
import { vnd } from "./performance";
import { Photo } from "./Photo";

export function DayPlan({
  watch,
  data,
  groups,
  now,
  go,
  ranked,
  review,
  showGrowth,
}: {
  watch?: Watch;
  data: Data;
  groups: Groups;
  now: number;
  go: (page: number, id?: string, code?: string) => void;
  ranked: Opportunity[];
  review?: { count: number; detail: string; open: () => void };
  showGrowth: () => void;
}) {
  const {
    schedule,
    blocked,
    manual,
    funds,
    candidate,
    source,
    mismatches,
    reason,
  } = daySummary(data, ranked, now, watch);
  const [clients, , drafts] = groups;
  const first = schedule[0];
  const actions = [
    ...(clients.length
      ? [
          {
            icon: UsersRound,
            label: "Hẹn khách",
            count: clients.length,
            detail: clients[0].title + " · " + clients[0].detail,
            open: () => go(8, clients[0].id),
          },
        ]
      : []),
    ...(first
      ? [
          {
            icon: CalendarClock,
            label: "Lịch hôm nay và quá hạn",
            count: schedule.length,
            detail:
              first.status +
              " · " +
              first.post.channel +
              " · " +
              new Date(first.post.at).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              }) +
              " · " +
              first.post.source.name,
            open: () => go(6, first.post.id),
          },
        ]
      : []),
    ...(review
      ? [{ icon: FileCheck2, label: "Kết quả chờ duyệt", ...review }]
      : []),
    ...(drafts.length
      ? [
          {
            icon: FileCheck2,
            label: "Bản nháp cần xem",
            count: drafts.length,
            detail: drafts[0].title + " · " + drafts[0].detail,
            open: () => go(4, drafts[0].id),
          },
        ]
      : []),
    ...(
      [
        ["blocked", blocked, "Liên kết tạm ngưng"],
        ["manual", manual, "Liên kết cần đối chiếu"],
      ] as const
    )
      .filter(([, n]) => n > 0)
      .map(([status, count, label]) => ({
        icon: Link2,
        label,
        count,
        detail: "Kiểm tra trong Marketing",
        open: () => go(5, "links:" + status),
      })),
    ...funds.map((g) => ({
      icon: Wallet,
      label: "Hoa hồng " + g.label.toLowerCase(),
      count: g.orders.length,
      detail: vnd(g.total) + " · Toàn sổ",
      open: () => go(10, "settlement:" + g.key),
    })),
  ];
  return (
    <div className="day-plan">
      {mismatches.length > 0 && (
        <details className="my-2 rounded-xl bg-slate-400/10 px-3">
          <summary className="py-3 cursor-pointer font-bold">
            {mismatches.length} sản phẩm lệch hoa hồng
          </summary>
          {mismatches.map((item) => (
            <p key={item.code} className="pb-2 break-all">
              {item.code} · Đã nhập {item.entered}% · Nguồn {item.rate}%
            </p>
          ))}
          <button className="accent min-h-11" onClick={() => go(5)}>
            Kiểm tra trong Marketing →
          </button>
        </details>
      )}
      {candidate ? (
        <button
          className="desk-pick"
          onClick={() => go(1, undefined, candidate.p.code)}
        >
          <Photo p={candidate.p} compact />
          <span className="min-w-0 grow">
            <small className="accent">Ưu tiên xem để bán · Khớp mã</small>
            <b>{candidate.p.name}</b>
            <small>{candidate.reason}</small>
            <small>
              {source?.feedCommission != null
                ? "Khớp tỷ lệ nguồn " + source.feedCommission + "%"
                : "Hoa hồng tự nhập " +
                  candidate.p.affiliate?.rate +
                  "% · Nguồn thiếu tỷ lệ"}
            </small>
            <small>
              {source?.sourceUpdatedAt
                ? "Nguồn cập nhật " +
                  new Date(source.sourceUpdatedAt).toLocaleString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  }) +
                  " (giờ Việt Nam)"
                : "Chưa rõ giờ cập nhật của nguồn"}
            </small>
            <small>Kiểm tra quyền hưởng trước khi đăng</small>
          </span>
          <ArrowRight />
        </button>
      ) : (
        <small className="my-2">
          {reason ||
            "Chưa có hàng đủ điều kiện ưu tiên bán. Cần số bán tuần tăng, link khớp mã và hoa hồng dương."}
        </small>
      )}
      <button
        className="desk-task"
        onClick={ranked.length ? showGrowth : () => go(2)}
      >
        <TrendingUp />
        <span className="min-w-0 grow">
          <b>
            {ranked.length
              ? "Xem xu hướng · " + ranked.length
              : "Tìm sản phẩm ngoài kho"}
          </b>
          {ranked.length > 0 && ranked[0] !== candidate && (
            <small>
              {ranked[0].p.name} · {ranked[0].reason}
            </small>
          )}
        </span>
        <ArrowRight />
      </button>
      {actions.map(({ icon: Icon, label, count, detail, open }) => (
        <button key={label} className="desk-task" onClick={open}>
          <Icon />
          <span className="min-w-0 grow">
            <b>
              {label} · {count}
            </b>
            <small className="truncate">{detail}</small>
          </span>
          <ArrowRight />
        </button>
      ))}
      {!actions.length && (
        <small className="mt-2">
          Chưa có lịch, hẹn, bài, kết quả chờ duyệt hoặc khoản hoa hồng cần kiểm
          tra.
        </small>
      )}
      <small className="mt-2">
        Lịch đăng và tư vấn được mô phỏng. Chạm từng nhóm để mở việc đầu tiên
        hoặc xem danh sách.
      </small>
    </div>
  );
}
