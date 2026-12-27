import type { Task } from "./db";
import { assignments, briefs, recommendations } from "./coordination.ts";
import { roomKeys } from "./rooms.ts";

export function dayPlan(t: Task, today: string) {
  if (t.paused || t.stage >= 4) return [];
  const assigned = new Set(assignments(t).map(a => a.room));
  const signals = recommendations(t, today);
  return roomKeys(t.stage).flatMap(room => {
    if (assigned.has(room)) return [];
    const warning = signals.find(s => s.room === room && s.text !== briefs[room]);
    if (t.dossier[room] && !warning) return [];
    return [{ room, instruction: briefs[room], reason: warning?.text ?? "Chưa có phiếu ở bước này",
      urgent: !!warning && ["finance","customers","source","analysis"].includes(room) }];
  }).sort((a,b) => Number(b.urgent) - Number(a.urgent));
}

export function validateSelection(t: Task, today: string, selected: string[]) {
  const available = dayPlan(t, today);
  if (!selected.length || new Set(selected).size !== selected.length ||
      selected.some(room => !available.some(item => item.room === room))) throw Error();
}
