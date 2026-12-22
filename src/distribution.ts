import { scheduleIssue } from "./scheduleCheck";
import { current, isPrompt, renderDraft } from "./content";
import type { Data, Draft, Post } from "./model";
import { available, currentPost, plan } from "./schedule";

export function channelFor(d: Draft): Post["channel"] {
  if (d.format === "Kịch bản TikTok") return "TikTok";
  if (d.format === "YouTube Shorts") return "YouTube Shorts";
  return "Facebook";
}

// Always use the stored revision, including after an approval was withdrawn.
export function consultation(data: Data, id: string, post?: Post) {
  const draft = data.drafts.find((d) => d.id === id);
  if (!draft?.approved || isPrompt(draft)) return;
  const product = data.products.find((p) => p.code === draft.code);
  if (!product || !current(draft, product)) return;
  if (
    post &&
    (scheduleIssue(data, post, Date.now()) ||
      !post.approved ||
      post.source.id !== id ||
      !currentPost(data, post))
  )
    return;
  return { draft, product };
}

export function relatedPosts(data: Data, draft: Draft) {
  return data.posts
    .filter((p) => p.source.id === draft.id && p.source.code === draft.code)
    .sort(
      (a, b) =>
        Number(a.completed != null) - Number(b.completed != null) ||
        a.at - b.at,
    );
}

export function scheduleDraft(
  data: Data,
  draft: Draft,
  channel: Post["channel"],
  at: number,
) {
  const saved = data.drafts.find((d) => d.id === draft.id);
  if (
    !saved ||
    !available(data, saved) ||
    saved.updated !== draft.updated ||
    saved.code !== draft.code ||
    saved.format !== draft.format ||
    renderDraft(saved) !== renderDraft(draft)
  )
    throw Error("Bản nháp đã thay đổi. Hãy kiểm tra và duyệt lại.");
  if (
    relatedPosts(data, saved).some(
      (p) => p.channel === channel && p.completed == null,
    )
  )
    throw Error(
      "Bài đã có lịch trên kênh này. Mở lịch bên dưới để sửa hoặc xóa.",
    );
  return plan(data, saved, [channel], at);
}
