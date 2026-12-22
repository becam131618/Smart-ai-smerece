import type { BusinessAlert } from "./businessAlerts";
import { campaignDesk } from "./campaignDesk";
import { slot } from "./campaign";
import type { Data } from "./model";
import type { agenda } from "./morning";
import { reviewInfo } from "./operations";

type Action = Omit<BusinessAlert, "group"> & {
  group: BusinessAlert["group"] | "Chiến dịch" | "Nội dung";
};

export function morningReport(
  data: Data,
  list: ReturnType<typeof agenda>["list"],
  warnings: BusinessAlert[],
  now: number,
) {
  const decisions = new Map<string, Action>();
  function add(row: Action) {
    const key = row.page + ":" + row.target;
    const prior = decisions.get(key);
    if (!prior) {
      decisions.set(key, row);
      return;
    }
    // A source check takes precedence over scheduling the same post.
    const source = [prior, row].find((r) => r.group === "Nguồn hàng");
    decisions.set(key, {
      ...(source ?? (row.rank < prior.rank ? row : prior)),
      rank: Math.min(prior.rank, row.rank),
    });
  }
  const blocked = new Set<string>();
  for (const campaign of campaignDesk(data, now)) {
    const { first, id, problem, unplanned } = campaign;
    if (first.sample) continue;
    if (problem) {
      blocked.add(id);
      add({
        page: 5,
        target: "campaign:" + id,
        code: first.code,
        group: "Chiến dịch",
        rank: 1,
        label: problem,
        detail: first.name + " · " + first.code,
      });
      continue;
    }
    for (const draft of unplanned) {
      const next = slot(draft);
      if (!next || next.at > now + 86400000) continue;
      add({
        page: 4,
        target: draft.id,
        group: "Chiến dịch",
        rank: next.at <= now ? 2 : 4,
        label:
          next.at <= now
            ? "Đã qua giờ dự kiến"
            : draft.approved
              ? "Cần đặt lịch mô phỏng"
              : "Duyệt bài trước giờ dự kiến",
        detail:
          first.name +
          " · " +
          first.code +
          " · " +
          next.channel +
          " · " +
          new Date(next.at).toLocaleString("vi-VN"),
      });
    }
  }
  const drafts = new Map(data.drafts.map((d) => [d.id, d]));
  for (const row of [
    ...warnings,
    ...list.map((r): Action => ({
      ...r,
      target: r.id,
      group:
        r.page === 4 ? "Nội dung" : r.page === 6 ? "Lịch đăng" : "Công việc",
    })),
  ]) {
    const campaign =
      row.page === 4 ? drafts.get(row.target)?.campaign : undefined;
    if (campaign && blocked.has(campaign.id)) continue;
    const reason = row.page === 1 ? reviewInfo(data, row.target)?.blocked : "";
    add(
      reason
        ? {
            ...row,
            rank: 3,
            label: "Cần xử lý trước khi duyệt",
            detail: row.detail + " · " + reason,
          }
        : row,
    );
  }
  const actions = [...decisions.values()].sort((a, b) => a.rank - b.rank);
  return { actions, urgent: actions.filter((r) => r.rank <= 2).length };
}
