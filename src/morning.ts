import { type Data, type Product } from "./model";
import { matches } from "./teamWork";
import { salesSignal, salesText, vietnamDay } from "./marketEvidence";
import { type Watch, type dailyPicks, watchId } from "./watch";
import { identify } from "./scout";
import { stockReviews, stockSignals } from "./stockReview";
import { type Groups, priorities } from "./priorities";

export function agenda(data: Data, groups: Groups, now: number) {
  const tasks = new Map(data.tasks.map((t) => [t.id, t]));
  const teams = new Map(data.teams.map((t) => [t.tasks.at(-1), t]));
  const products = new Map(data.products.map((p) => [p.code, p]));
  const list = priorities(data, groups, now)
    .map((row) => {
      const task = row.page === 1 ? tasks.get(row.id) : undefined;
      if (!task) return { ...row, agent: undefined };
      const team = teams.get(row.id);
      const agent = data.agents[task.agent];
      const stale = team && !matches(team, products.get(team.product.code));
      const paused = !agent.active;
      return {
        ...row,
        agent: task.agent,
        label: stale
          ? "Kiểm tra lại sản phẩm"
          : paused
            ? "Nhân viên tạm dừng"
            : row.label,
        detail: agent.name + " · " + task.title,
        rank: stale || paused ? 3 : row.rank,
      };
    })
    .sort((a, b) => a.rank - b.rank);
  const staff = data.agents
    .map((agent, i) => ({
      name: agent.name,
      i,
      rows: list.filter((r) => r.agent === i),
    }))
    .filter((a) => a.rows.length)
    .sort(
      (a, b) =>
        a.rows[0].rank - b.rows[0].rank || b.rows.length - a.rows.length,
    );
  return { list, staff };
}

export type Opportunity = {
  p: Product;
  stock: boolean;
  reason: string;
  rank: number;
  gain: number;
};
export function opportunities(
  data: Data,
  watch: Watch | undefined,
  picks: ReturnType<typeof dailyPicks> | undefined,
  now: number,
) {
  const fresh =
    watch && vietnamDay(watch.at) === vietnamDay(now) ? watch : undefined;
  const changes = stockReviews(data.products, fresh, now);
  const pending = new Set(changes.map((x) => x.old.code));
  const steps = new Map(
    stockSignals(data.products, fresh, now).map((x) => [x.p.code, x.pace]),
  );
  const sources = new Map(fresh?.offers.map((o) => [watchId(o), o]));
  const stale = new Set(
    data.teams
      .filter(
        (t) =>
          !matches(
            t,
            data.products.find((p) => p.code === t.product.code),
          ),
      )
      .map((t) => t.product.code),
  );
  const seen = new Set<string>();
  const ranked: Opportunity[] = [];
  for (const p of data.products) {
    if (
      !p.url ||
      p.origin === "Mẫu" ||
      p.research?.sample ||
      pending.has(p.code) ||
      stale.has(p.code)
    )
      continue;
    const id = identify(p.url).key;
    const source = sources.get(id);
    if (
      seen.has(id) ||
      [p.shopeeInfo?.ends, source?.shopee?.ends].some(
        (t) => t != null && t <= now,
      ) ||
      [p.shopeeInfo?.rating, source?.rating].some((r) => r != null && r < 4.5)
    )
      continue;
    const sales = salesSignal(p.weeklySales, now);
    const pace = steps.get(p.code);
    if (sales?.fresh && sales.delta < 0) continue;
    if (sales?.qualified) {
      ranked.push({
        p,
        stock: true,
        rank: 2,
        gain: sales.delta,
        reason: "Tăng theo tuần · " + salesText(sales) + " · đến " + sales.end,
      });
    } else if (pace) {
      ranked.push({
        p,
        stock: true,
        rank: 1,
        gain: pace.now - pace.before,
        reason:
          "Tín hiệu sớm · " +
          Math.round(pace.before) +
          " → " +
          Math.round(pace.now) +
          " lượt/24 giờ ước tính",
      });
    } else continue;
    seen.add(id);
  }
  if (fresh && picks?.today)
    for (const { item, reason, rank, gain } of picks.radar.ranked) {
      if (item.shopee?.ends && item.shopee.ends <= now) continue;
      ranked.push({ p: item.p, stock: false, reason, rank, gain });
    }
  return {
    changes: changes.length,
    ranked: ranked.sort((a, b) => b.rank - a.rank || b.gain - a.gain),
  };
}
