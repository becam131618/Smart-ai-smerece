import { changedSourceDraft } from "./resumePost";
import { failureHelp } from "./sourceFailure";
import { retryTargets } from "./scheduleBatch";
import { today } from "./business";
import { draftMarket } from "./draftCheck";
import type { Data } from "./model";
import type { agenda } from "./morning";
import { alerts } from "./operations";
import { state } from "./schedule";
import { lastCheck, scheduleIssue } from "./scheduleCheck";

export type BusinessAlert = {
  page: number;
  target: string;
  code?: string;
  label: string;
  detail: string;
  group: "Nguồn hàng" | "Lịch đăng" | "Công việc" | "Đối soát";
  rank: number;
};
const time = (at: number) =>
  new Date(at).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

export function businessAlerts(
  data: Data,
  list: ReturnType<typeof agenda>["list"],
  now: number,
) {
  const rows: BusinessAlert[] = [];
  const pending = new Set<string>();
  const sources = new Map<string, { row: BusinessAlert; count: number }>();
  const failed = new Set(retryTargets(data).map((p) => p.code));
  const reasons = new Map(data.scheduleFailures.map((f) => [f.code, f.reason]));
  const upcoming = now + 86400000;
  const stock = new Map(data.products.map((p) => [p.code, p]));
  for (const post of data.posts
    .filter((x) => x.completed === undefined)
    .sort((a, b) => a.at - b.at)) {
    const p = stock.get(post.source.code);
    const status = state(data, post, now);
    const detail = post.channel + " · " + time(post.at);
    const base = {
      page: 6,
      target: post.id,
      detail: post.source.name + " · " + detail,
    };
    if (status === "Cần lập lại") {
      rows.push({
        ...base,
        group: "Lịch đăng",
        label: "Cần lập lại lịch",
        rank: 2,
      });
      if (p && !failed.has(p.code)) {
        const draft = changedSourceDraft(data, post);
        if (draft) {
          const issue = scheduleIssue(data, post, now);
          if (issue) {
            rows.push({
              ...base,
              code: p.code,
              group: "Nguồn hàng",
              label: "Kiểm tra nguồn trước khi khôi phục",
              detail: base.detail + " · " + issue,
              rank: 0,
            });
          } else if (!pending.has(draft.id)) {
            pending.add(draft.id);
            rows.push({
              page: 4,
              target: draft.id,
              group: "Nguồn hàng",
              label: draft.approved
                ? "Khôi phục lịch từ bài đã duyệt"
                : "Duyệt lại bài sau khi đổi nguồn",
              detail:
                p.code + " · " + p.name + " · " + draft.format + " · " + detail,
              rank: 1,
            });
          }
        }
      }
      if (!p || !failed.has(p.code)) continue;
    }
    if (p && draftMarket(p)) {
      const check = lastCheck(data, p);
      const issue = scheduleIssue(data, post, now);
      const reason =
        issue ||
        (failed.has(p.code)
          ? "Chưa đọc được nguồn · " + failureHelp(reasons.get(p.code)).title
          : "") ||
        (post.at <= upcoming &&
          (!check
            ? "Chưa kiểm tra nguồn"
            : check.checked > now || today(check.checked) !== today(now)
              ? "Cần đọc lại nguồn hôm nay"
              : check.stock === "unknown"
                ? "Chưa rõ tồn kho"
                : check.archive
                  ? "Đối chiếu lại bản lưu với sàn"
                  : ""));
      if (reason) {
        const previous = sources.get(p.code);
        const rank = issue ? 0 : 2;
        if (!previous || rank < previous.row.rank) {
          sources.set(p.code, {
            count: (previous?.count ?? 0) + 1,
            row: {
              ...base,
              group: "Nguồn hàng",
              code: p.code,
              label: p.name,
              detail: reason + " · " + detail,
              rank,
            },
          });
        } else previous.count++;
      }
      if (issue || status === "Cần lập lại") continue;
    }
    if (status === "Cần kiểm tra nguồn") {
      rows.push({ ...base, group: "Lịch đăng", label: status, rank: 0 });
    } else if (post.at <= upcoming) {
      const due = post.at <= now;
      rows.push({
        ...base,
        group: "Lịch đăng",
        label:
          status === "Chờ duyệt"
            ? "Duyệt lịch"
            : due
              ? "Đến giờ chạy thử"
              : "Sắp đến giờ đăng thử",
        rank: due ? 1 : 4,
      });
    }
  }
  for (const { row, count } of sources.values())
    rows.push({ ...row, label: row.label + " · " + count + " lịch" });
  for (const item of list) {
    if (item.page === 6 || item.page === 4) continue;
    rows.push({
      group: "Công việc",
      page: item.page,
      target: item.id,
      label: item.label,
      detail: item.detail,
      rank: item.rank,
    });
  }
  for (const row of alerts(data, now))
    rows.push({ ...row, page: 10, group: "Đối soát", rank: 3 });
  return rows.sort((a, b) => a.rank - b.rank);
}
