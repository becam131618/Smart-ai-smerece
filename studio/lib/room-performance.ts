import type { Task } from "./db";
import { workQueue } from "./coordination.ts";
import { vietnamDay } from "./sales-board.ts";
import { rooms } from "./rooms.ts";

export function* submissions(tasks: Task[]) {
  for (const task of tasks) {
    const open = new Map<string, string>();
    for (const event of task.history) {
      if (event.action === "approve" || event.action === "reject") open.clear();
      if (event.action === "assign" && event.room && event.due)
        open.set(event.room, event.due);
      if (event.action !== "save") continue;
      const due = open.get(event.note);

      if (!due || !Object.hasOwn(rooms, event.note)) continue;
      open.delete(event.note);
      const time = Date.parse(event.at);
      if (!Number.isFinite(time)) continue;
      yield { room: event.note, day: vietnamDay(time), due, title: task.title };
    }
  }
}

export function roomPerformance(tasks: Task[], today: string) {
  const stats = new Map(Object.keys(rooms).map(room => [room, {
    room, onTime: 0, late: 0, pending: 0, overdue: 0, nextId: "",
  }]));
  for (const entry of submissions(tasks)) {
    const row = stats.get(entry.room)!;
    if (entry.day <= entry.due) row.onTime++;
    else row.late++;
  }
  for (const job of workQueue(tasks, today)) {
    const row = stats.get(job.room);
    if (!row) continue;
    row.pending++;
    if (job.late) row.overdue++;
    row.nextId ||= job.id;
  }
  return [...stats.values()].map(row => {
    const submitted = row.onTime + row.late;
    const rate = submitted ? Math.round(row.onTime * 100 / submitted) : null;
    const advice = row.overdue ? "Gỡ vướng cho phiếu quá hạn trước khi giao thêm việc."
      : row.late ? "Rà soát nguyên nhân nộp trễ và đặt mốc kiểm tra trước hạn."
      : row.pending ? "Kiểm tra tiến độ phiếu ưu tiên và xác nhận hạn nộp."
      : submitted ? "Duy trì lịch kiểm tra hiện tại." : "";
    return { ...row, submitted, rate, advice };
  }).sort((a,b) => b.overdue - a.overdue || b.late - a.late || b.pending - a.pending);
}
