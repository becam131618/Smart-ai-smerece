import { slot } from "./campaign";
import { current } from "./content";
import { offerIssue } from "./draftCheck";
import { salesSignal } from "./marketEvidence";
import type { Data, Draft } from "./model";
import { reviewStatus } from "./reviewQueue";

export function campaignDesk(data: Data, now: number) {
  const groups = new Map<string, Draft[]>();
  for (const draft of data.drafts) {
    if (!draft.campaign) continue;
    const id = draft.campaign.id;
    const rows = groups.get(id) ?? [];
    rows.push(draft);
    groups.set(id, rows);
  }
  const products = new Map(data.products.map((p) => [p.code, p]));
  return Array.from(groups, ([id, drafts]) => {
    const first = drafts[0],
      product = products.get(first.code);
    const jobs = data.tasks.filter(
      (t) =>
        t.campaignId === id &&
        (t.stage !== "Hoàn thành" ||
          (t.result.trim() && (!t.review || t.review === "Chờ duyệt"))),
    );
    const ids = new Set(drafts.map((d) => d.id));
    const posts = data.posts
      .filter((p) => ids.has(p.source.id))
      .sort((a, b) => a.at - b.at);
    const pending = posts
      .filter((p) => p.completed === undefined)
      .map((post) => ({ post, status: reviewStatus(data, post, now) }));
    const attention = pending.find((x) => x.status !== "Đã lên lịch");
    const stale = drafts.find((d) => !current(d, product));
    const missing = drafts
      .filter((d) => !d.approved)
      .sort((a, b) => (slot(a)?.at ?? Infinity) - (slot(b)?.at ?? Infinity))[0];
    const unplanned = drafts
      .filter(
        (d) =>
          slot(d) &&
          !posts.some(
            (p) => p.source.id === d.id && p.channel === slot(d)?.channel,
          ),
      )
      .sort((a, b) => slot(a)!.at - slot(b)!.at);
    const start = first.campaign!.start;
    const blocked =
      product &&
      [
        ...unplanned.map((d) => slot(d)!.at),
        ...pending.map((x) => x.post.at),
        now,
      ].some((at) => offerIssue(product, now, at));
    const problem = stale
      ? "Thông tin kho đã thay đổi"
      : blocked
        ? "Kiểm tra hạn ưu đãi"
        : drafts.length < 4
          ? "Thiếu bản nháp"
          : "";
    const sales =
      !problem && !first.sample
        ? salesSignal(product?.weeklySales, now)
        : undefined;
    const next = attention ?? pending[0];
    const rank = problem
      ? 0
      : attention
        ? 1
        : missing || jobs.length
          ? 2
          : unplanned.length
            ? 3
            : next
              ? 4
              : 5;
    return {
      id,
      first,
      product: stale ? undefined : product,
      problem,
      rank,
      start,
      jobs,
      missing,
      next,
      unplanned,
      sales,
      approved: drafts.filter((d) => d.approved && current(d, product)).length,
      at: next?.post.at ?? (unplanned.length ? slot(unplanned[0])!.at : start),
    };
  }).sort((a, b) => a.rank - b.rank || a.at - b.at);
}
export type CampaignRows = ReturnType<typeof campaignDesk>;
