import type { Task } from "./db";
import { workQueue } from "./coordination.ts";
import { submissions } from "./room-performance.ts";

export function eveningReport(tasks: Task[], today: string) {
  const tomorrow = new Date(Date.parse(today) + 86400000).toISOString().slice(0, 10);
  const submitted = Array.from(submissions(tasks)).filter(s => s.day === today);
  const onTime = submitted.filter(s => s.day <= s.due).length;
  const queue = workQueue(tasks, today);
  const carry = queue.filter(j => j.due <= today);
  const upcoming = queue.filter(j => j.due === tomorrow);
  return { tomorrow, submitted, onTime, carry, upcoming };
}
