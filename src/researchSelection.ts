import type { Offer } from "./discovery";
import type { Data } from "./model";
import { identify } from "./marketIdentity";
import {
  assignResearch,
  openResearch,
  researchNote,
  researchPriority,
} from "./publicResearch";

// Input order is the public ranking after the user's marketplace and growth filters.
export function researchPicks(data: Data, ranked: Offer[], at: number) {
  const seen = new Set(
    data.products.flatMap((p) =>
      p.url ? [p.code, identify(p.url).key] : [p.code],
    ),
  );
  const picks = [];
  for (const item of ranked) {
    const { p } = item;
    if (!p.photo || !p.url || p.origin !== "Danh mục" || p.research?.sample)
      continue;
    const { market, code } = identify(p.url);
    if (!code || seen.has(code) || !["Shopee", "Lazada"].includes(market))
      continue;
    if (researchPriority(item, at).level < 3) continue;
    const reason = researchNote(item, at).priority;
    seen.add(code);
    picks.push({ item, code, market, reason, task: openResearch(data, item) });
    if (picks.length === 3) break;
  }
  return picks;
}

// Recheck eligibility at submission. Save the new reports and history together.
export function assignPicks(data: Data, selected: Offer[], at: number) {
  if (!data.agents[1].active || !selected.length || selected.length > 3) return;
  const eligible = researchPicks(data, selected, at);
  if (eligible.length !== selected.length || eligible.some((p) => p.task))
    return;
  let patch = { tasks: data.tasks, agents: data.agents };
  for (const { item } of eligible.reverse()) {
    const next = assignResearch({ ...data, ...patch }, item, at);
    if (!next) return;
    patch = next;
  }
  return patch;
}
