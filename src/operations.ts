import type { Data } from "./model";
import { handoff, planTeam, teamForTask, teamState } from "./handoff";
import { performanceByProduct } from "./performance";

export function alerts(data: Data, now: number) {
  const rows: { label: string; detail: string; target: string }[] = [];
  const orders = data.orders;
  const missing = orders.filter((o) => o.kind && o.cost == null);
  const unknown = orders.filter((o) => !o.kind);
  for (const [list, label] of [
    [unknown, "chưa phân loại"],
    [missing, "thiếu chi phí"],
  ] as const) {
    if (list.length)
      rows.push({
        label: list.length + " đơn " + label,
        detail: "Mở đơn " + list[0].ref + " để bổ sung",
        target: "order:" + list[0].ref,
      });
  }
  if (data.agents[6].active) {
    const groups = performanceByProduct(orders, data.products, now);
    for (const decision of ["Tạm dừng", "Kiểm tra liên kết", "Đối chiếu kho"]) {
      const matches = groups.filter((r) => r.decision === decision);
      if (matches.length)
        rows.push({
          label: decision + " · " + matches.length + " mục",
          detail: matches[0].item + " · " + matches[0].reason,
          target: "decision:" + decision,
        });
    }
  }
  return rows;
}
export function reviewInfo(data: Data, id: string) {
  const task = data.tasks.find((t) => t.id === id);
  if (
    !task ||
    !task.result.trim() ||
    task.review === "Đã duyệt" ||
    task.review === "Từ chối"
  )
    return;
  const code = teamForTask(data, id);
  const team = data.teams.find((t) => t.product.code === code);
  const state = team && teamState(data, team);
  if (state && state.latest.id !== id) return;
  const next = team ? data.agents[task.agent + 1] : undefined;
  const blocked = state?.stale
    ? "Thông tin sản phẩm đã đổi. Mở quy trình để kiểm tra."
    : !data.agents[task.agent].active
      ? "Nhân viên đang tạm dừng."
      : next && !next.active
        ? next.name + " đang tạm dừng. Bật nhận nhiệm vụ trước khi bàn giao."
        : "";
  return { task, team, next, blocked };
}
export async function approveResult(
  data: Data,
  id: string,
): Promise<Partial<Data>> {
  const info = reviewInfo(data, id);
  if (!info || info.blocked)
    throw Error(info?.blocked || "Kết quả không còn chờ duyệt.");
  const { task, team } = info;
  if (team) {
    const p = data.products.find((p) => p.code === team.product.code)!;
    return handoff(data, await planTeam(p), { type: "approve", id });
  }
  const time = new Date().toLocaleString("vi-VN");
  return {
    tasks: data.tasks.map((t) =>
      t.id === id ? { ...t, time, stage: "Hoàn thành", review: "Đã duyệt" } : t,
    ),
    agents: data.agents.map((a, i) =>
      i === task.agent
        ? {
            ...a,
            history: [
              time + " · " + task.title + " · Đã duyệt · " + task.result,
              ...a.history,
            ],
          }
        : a,
    ),
  };
}
