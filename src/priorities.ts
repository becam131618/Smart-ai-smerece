import type { daily } from "./daily";
import { analyzeShopee } from "./shopeeAnalysis";
import { salesText } from "./marketEvidence";
import type { dailyPicks } from "./watch";
import type { Data } from "./model";
import { today } from "./business";
import { state } from "./schedule";

export type Groups = ReturnType<typeof daily>;
export function priorities(data: Data, groups: Groups, now: number) {
  const [appointments, posts, drafts, tasks] = groups;
  const day = today(now);
  const result: {
    id: string;
    page: number;
    label: string;
    detail: string;
    rank: number;
  }[] = [];
  const clients = new Map(data.customers.map((c) => [c.id, c]));
  for (const row of appointments) {
    const c = clients.get(row.id)!;
    const late = c.follow < day;
    result.push({
      id: c.id,
      page: 8,
      label: late ? "Khách quá hẹn" : "Hẹn khách hôm nay",
      detail: c.follow.split("-").reverse().join("/") + " · " + c.name,
      rank: late ? 0 : 2,
    });
  }
  const schedules = new Map(data.posts.map((p) => [p.id, p]));
  for (const row of posts) {
    const status = state(data, schedules.get(row.id)!, now);
    if (status === "Đã lên lịch") continue;
    result.push({
      ...row,
      label:
        status === "Đến hạn"
          ? "Đến giờ chạy thử"
          : status === "Cần lập lại"
            ? "Kiểm tra lịch cũ"
            : "Duyệt lịch",
      detail: row.title + " · " + row.detail,
      rank: status === "Đến hạn" ? 1 : 4,
    });
  }
  const work = new Map(data.tasks.map((t) => [t.id, t]));
  for (const row of tasks) {
    const task = work.get(row.id);
    if (row.page === 5)
      result.push({ ...row, label: "Kế hoạch đến hạn", rank: 3 });
    else if (task && (task.result.trim() || task.review === "Từ chối")) {
      const fix = task.review === "Từ chối";
      result.push({
        ...row,
        label: fix ? "Sửa kết quả" : "Duyệt kết quả",
        detail: row.title + " · " + data.agents[task.agent].name,
        rank: fix ? 3 : 5,
      });
    }
  }
  for (const row of drafts)
    result.push({
      ...row,
      label: "Kiểm tra bản nháp",
      detail: row.title + " · " + row.detail,
      rank: 6,
    });
  return result.sort((a, b) => a.rank - b.rank);
}
export function spotlight(picks?: ReturnType<typeof dailyPicks>) {
  if (!picks?.today) return;
  const eligible = (o: (typeof picks.rows)[number]) =>
    analyzeShopee(o)?.priority !== 0;
  const strong = picks.rows.find((o) => analyzeShopee(o)?.priority === 3);
  const rising = picks.rows.find(
    (o) => o.sales?.qualified && analyzeShopee(o)?.priority !== 0,
  );
  const item =
    strong ??
    rising ??
    picks.newRows.find(eligible) ??
    picks.updates.find(eligible) ??
    picks.rows.find(eligible);
  if (!item) return;
  return {
    item,
    reason: strong
      ? "Tăng theo tuần · " +
        salesText(item.sales) +
        " · " +
        item.p.feedCommission +
        "% hoa hồng tối đa"
      : rising
        ? "Lượt bán theo tuần · " + salesText(item.sales)
        : item.change || "Phù hợp tiêu chí · Cần kiểm tra sức mua",
  };
}
