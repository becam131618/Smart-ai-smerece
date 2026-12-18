import { launch } from "./launch";
import type { Data } from "./model";
import { due, today, budgetLabel } from "./business";
import { state } from "./schedule";
import { current } from "./content";

export function daily(data: Data, now: number) {
  const day = today(now);
  const clients = data.customers
    .filter((c) => due(c, day))
    .sort((a, b) => a.follow.localeCompare(b.follow))
    .map((c) => ({
      id: c.id,
      page: 8,
      title: c.name,
      detail:
        (c.follow < day ? "Quá hẹn" : "Hôm nay") +
        " · " +
        c.follow.split("-").reverse().join("/") +
        (c.interest ? " · " + c.interest : "") +
        (c.budget ? " · " + budgetLabel(c.budget) : ""),
    }));
  const schedules = data.posts
    .filter((p) => p.completed === undefined)
    .sort((a, b) => a.at - b.at)
    .flatMap((p) => {
      const status = state(data, p, now);
      if (status === "Đã lên lịch" && today(p.at) !== day) return [];
      return [
        {
          id: p.id,
          page: 6,
          title: p.channel + " · " + p.source.name,
          detail:
            status +
            " · " +
            new Date(p.at).toLocaleString("vi-VN", {
              day: "2-digit",
              month: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            }),
        },
      ];
    });
  const drafts = data.drafts
    .filter((d) => !d.approved)
    .map((d) => ({
      id: d.id,
      page: 4,
      title: d.name,
      detail:
        d.format +
        " · " +
        (current(
          d,
          data.products.find((p) => p.code === d.code),
        )
          ? "Chờ duyệt"
          : "Cần tạo lại"),
    }));
  const tasks = data.tasks
    .filter(
      (t) =>
        t.stage !== "Hoàn thành" ||
        (t.result.trim() && (!t.review || t.review === "Chờ duyệt")),
    )
    .map((t) => ({
      id: t.id,
      page: 1,
      title: t.title,
      detail:
        data.agents[t.agent].name +
        " · " +
        (t.review === "Từ chối"
          ? "Cần sửa"
          : t.result.trim() && (!t.review || t.review === "Chờ duyệt")
            ? "Chờ duyệt"
            : t.stage),
    }));
  if (data.brand) {
    const b = data.brand;
    const pending = launch(b, day).filter((r) => r.due && !r.done);
    if (pending.length)
      tasks.unshift({
        id: "launch",
        page: 5,
        title:
          (b.demo ? "Mẫu · " : "") +
          b.name +
          " · " +
          pending.length +
          " việc đến hạn",
        detail: pending[0].title,
      });
  }
  return [clients, schedules, drafts, tasks];
}
export const shortcuts = [
  "Tổng quan",
  "Văn phòng",
  "Săn hàng",
  "Kho",
  "Nội dung",
  "Tiếp thị",
  "Lịch đăng",
  "Tư vấn",
  "Khách",
  "Tự động",
  "Báo cáo",
  "Cài đặt",
];
export const standard = [2, 3, 4, 7];
export function loadDock() {
  try {
    const ids = JSON.parse(localStorage.getItem("smart-dock") || "null");
    if (
      Array.isArray(ids) &&
      ids.length === 4 &&
      new Set(ids).size === 4 &&
      ids.every((n) => Number.isInteger(n) && n > 0 && n < shortcuts.length)
    )
      return ids as number[];
  } catch {
    /* Thiết bị không cho phép lưu tùy chọn */
  }
  return standard;
}
