import type { Task } from "./db";
import type { ContentVersion } from "./daily-content";

type Campaign = ContentVersion["campaign"];
export const identity = (campaign: Campaign) => JSON.stringify(Object.entries(campaign).sort(([a], [b]) => a.localeCompare(b)));

export function boardData(tasks: Pick<Task, "id" | "title" | "paused" | "dossier" | "library">[]) {
  return tasks.flatMap(task => {
    const current = task.dossier.campaign;
    if (!current) return [];
    const key = identity(current);
    const groups = new Map<string, Campaign>([[key, current]]);
    const latest = new Map<string, ContentVersion>();
    const posts = task.library.flatMap(item => {
      const group = identity(item.campaign);
      if (group === key) latest.set(item.date, item);
      const plan = item.publication;
      if (item.status !== "approved" || !plan || plan.status === "cancelled") return [];
      groups.set(group, item.campaign);
      return [{ group, when: plan.day + "T" + plan.time, done: plan.status === "done",
        headline: item.draft.headline, version: item.number }];
    });
    return Array.from(groups, ([group, campaign]) => {
      const scheduled = posts.filter(post => post.group === group);
      const pending = group !== key ? [] : Array.from(latest.values())
        .filter(item => item.status === "pending")
        .map(item => ({ date: item.date, headline: item.draft.headline, version: item.number }));
      return {
        id: task.id, title: task.title, paused: task.paused, previous: group !== key,
        name: campaign.name, channel: campaign.channel, start: campaign.start, end: campaign.end,
        pending, scheduled, done: scheduled.filter(post => post.done).length,
      };
    });
  });
}

export type BoardData = ReturnType<typeof boardData>;
const day = 86400000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function boardWeek(data: BoardData, now: number, selected: string) {
  const local = new Date(now + 7 * 3600000).toISOString().slice(0, 16);
  const date = new Date((selected || local.slice(0, 10)) + "T00:00:00Z");
  const monday = date.getTime() - ((date.getUTCDay() + 6) % 7) * day;
  const start = iso(monday);
  const end = iso(monday + 6 * day);
  const posts = data.flatMap((campaign, index) =>
    campaign.scheduled.map(post => ({ ...post, index, late: !post.done && post.when < local })))
    .sort((a, b) => a.when.localeCompare(b.when));
  return {
    start, end, previous: iso(monday - 7 * day), next: iso(monday + 7 * day),
    week: posts.filter(post => post.when.slice(0, 10) >= start && post.when.slice(0, 10) <= end),
    overdue: posts.filter(post => post.late),
    pending: data.flatMap((campaign, index) => campaign.pending.map(item => ({ ...item, index }))),
  };
}
