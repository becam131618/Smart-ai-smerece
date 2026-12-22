import type { Data, Post } from "./model";
import { current } from "./content";
import { available, currentPost, plan } from "./schedule";
import { lastCheck, scheduleIssue } from "./scheduleCheck";

export function changedSourceDraft(data: Data, post: Post) {
  if (post.completed !== undefined) return;
  const p = data.products.find((x) => x.code === post.source.code);
  if (!p || !lastCheck(data, p)) return;
  const draft = data.drafts.find(
    (d) => d.id === post.source.id && d.code === p.code,
  );
  if (
    draft &&
    draft.format === post.source.format &&
    draft.link !== post.source.link &&
    current(draft, p)
  )
    return draft;
}

export function resumeIssue(data: Data, post: Post, now: number, at: number) {
  const product = data.products.find((p) => p.code === post.source.code);
  if (
    product &&
    data.scheduleFailures.some(
      (f) => f.code === product.code && f.url === product.url,
    )
  )
    return "Nguồn đang lỗi. Kiểm tra lại trước khi duyệt.";
  return scheduleIssue(data, { ...post, at }, now);
}

export function suggestTime(data: Data, post: Post, now: number) {
  const minute = 60000;
  const busy = new Set(
    data.posts
      .filter(
        (p) =>
          p.id !== post.id &&
          p.completed === undefined &&
          p.channel === post.channel,
      )
      .map((p) => Math.floor(p.at / minute)),
  );
  // Prefer a review buffer. If the offer ends sooner, try the earliest free minute.
  for (const start of [
    Math.ceil(now / minute) + 15,
    Math.floor(now / minute) + 1,
  ]) {
    let slot = start;
    while (busy.has(slot)) slot++;
    const at = slot * minute;
    if (!resumeIssue(data, post, now, at)) return at;
  }
}

export function resumePost(data: Data, post: Post, now: number, at = post.at) {
  const draft = changedSourceDraft(data, post);
  if (
    !data.posts.includes(post) ||
    !draft ||
    !available(data, draft) ||
    currentPost(data, post)
  )
    throw Error("Lịch hoặc bài đã đổi. Kiểm tra lại bản đã duyệt.");
  if (!Number.isFinite(at) || at <= now)
    throw Error("Chọn giờ mới sau thời điểm hiện tại.");
  const issue = resumeIssue(data, post, now, at);
  if (issue) throw Error(issue);
  const [updated] = plan(data, draft, [post.channel], at, post.id);
  return data.posts.map((x) => (x === post ? { ...updated, id: post.id } : x));
}
