import type { Data, Post, Product, ScheduleCheck } from "./model";
import { draftMarket, offerIssue, priceIssue, sourceFacts } from "./draftCheck";
import type { PublicBatch } from "./publicMarket";

export function lastCheck(data: Data, p: Product) {
  return data.scheduleChecks.find((c) => c.code === p.code && c.url === p.url);
}
export function scheduleIssue(data: Data, post: Post, now: number) {
  if (post.completed !== undefined) return "";
  const p = data.products.find((x) => x.code === post.source.code);
  if (!p) return "";
  const issue = offerIssue(p, now, post.at);
  if (issue) return issue;
  const check = lastCheck(data, p);
  return check && draftMarket(p) ? priceIssue(p, now, post.at, check) : "";
}
export function reviewSchedule(
  data: Data,
  p: Product,
  batch: PublicBatch,
  now: number,
  archive: boolean,
) {
  if (
    !draftMarket(p) ||
    !data.products.includes(p) ||
    !data.posts.some(
      (x) => x.source.code === p.code && x.completed === undefined,
    )
  )
    throw Error("Lịch hoặc sản phẩm đã thay đổi. Hãy kiểm tra lại.");
  const check: ScheduleCheck = sourceFacts(p, batch, now, archive);
  const scheduleChecks = [
    check,
    ...data.scheduleChecks.filter((c) => c.code !== p.code),
  ];
  const next = { ...data, scheduleChecks };
  const posts = data.posts.map((post) =>
    post.source.code === p.code &&
    post.approved &&
    scheduleIssue(next, post, now)
      ? { ...post, approved: false }
      : post,
  );
  return { scheduleChecks, posts };
}
