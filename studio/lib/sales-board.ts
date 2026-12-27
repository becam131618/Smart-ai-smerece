import type { Task } from "./db";
import { followUp } from "./sales.ts";

export const groups = ["Nóng", "Ấm", "Lạnh", "Chưa phân loại", "Tạm dừng", "Ngừng liên hệ"] as const;
export type Group = typeof groups[number];

function classify(status: string, paused: boolean): Group {
  if (status === "Ngừng liên hệ") return "Ngừng liên hệ";
  if (paused) return "Tạm dừng";
  if (status === "Quan tâm") return "Nóng";
  if (status === "Đang tư vấn" || status === "Hẹn lại") return "Ấm";
  if (status === "Mới") return "Lạnh";
  return "Chưa phân loại";
}

function suggestion(group: Group, next: string, today: string) {
  if (group === "Ngừng liên hệ") return "Tôn trọng yêu cầu ngừng liên hệ. Không gửi tin hoặc gọi lại.";
  if (group === "Tạm dừng") return "Chờ quản lý tiếp tục nhiệm vụ.";
  if (next > today) return "Chuẩn bị nội dung và chờ đến ngày hẹn.";
  if (group === "Nóng") return "Xác minh giá và tồn kho, chuẩn bị phương án đúng nhu cầu.";
  if (group === "Ấm") return "Rà soát băn khoăn, chuẩn bị giải đáp và xác nhận lịch hẹn.";
  if (group === "Lạnh") return "Làm rõ nhu cầu và ngân sách trước khi giới thiệu sản phẩm.";
  return "Cập nhật trạng thái tư vấn để phân loại khách.";
}

export function vietnamDay(ms: number) {
  return new Date(ms + 7 * 3600000).toISOString().slice(0, 10);
}

type SalesTask = Pick<Task, "stage" | "paused" | "id" | "title" | "version" | "dossier" | "other_leads">;

export function salesBoard(tasks: SalesTask[], today: string) {
  return tasks.flatMap(t => {
    if (t.stage !== 3) return [];
    return [t.dossier, ...t.other_leads].flatMap(({ customers: c }, position) => {
      if (!c) return [];
      const group = classify(c.status, t.paused);
      const excluded = group === "Ngừng liên hệ" || group === "Tạm dừng";
      const next = excluded ? "" : c.next || "";
      const priority = excluded ? 4 : !next ? 3 : next < today ? 0 : next === today ? 1 : 2;
      return [{
        id: t.id, version: t.version, index: position - 1, paused: t.paused,
        product: t.dossier.source?.name || t.title, title: t.title,
        alias: c.alias, channel: c.channel, status: c.status, group, next, priority,
        appointment: excluded ? group : followUp(c, today),
        action: suggestion(group, next, today),
      }];
    });
  }).sort((a, b) => a.priority - b.priority || a.next.localeCompare(b.next) ||
    groups.indexOf(a.group) - groups.indexOf(b.group) || a.alias.localeCompare(b.alias, "vi"));
}
