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

export function resumePost(data: Data, post: Post, now: number) {
  const draft = changedSourceDraft(data, post);
  if (
    !data.posts.includes(post) ||
    !draft ||
    !available(data, draft) ||
    currentPost(data, post)
  )
    throw Error("Lịch hoặc bài đã đổi. Kiểm tra lại bản đã duyệt.");
  if (post.at <= now) throw Error("Đã đến giờ đăng. Mở lịch để chọn giờ mới.");
  if (
    data.scheduleFailures.some(
      (f) =>
        f.code === draft.code &&
        data.products.some((p) => p.code === draft.code && p.url === f.url),
    )
  )
    throw Error("Cần kiểm tra lại nguồn đang lỗi.");
  const issue = scheduleIssue(data, post, now);
  if (issue) throw Error(issue);
  const [updated] = plan(data, draft, [post.channel], post.at, post.id);
  return data.posts.map((x) => (x === post ? { ...updated, id: post.id } : x));
}
