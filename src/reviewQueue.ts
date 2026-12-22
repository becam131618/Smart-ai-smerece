import type { Data, Post } from "./model";
import { state } from "./schedule";
import { today } from "./business";
import { daily } from "./daily";

export const pendingStates = [
  "Chờ duyệt",
  "Cần kiểm tra nguồn",
  "Cần lập lại",
] as const;
export function reviewStatus(data: Data, p: Post, now: number) {
  const status = state(data, p, now);
  if (
    status === "Chờ duyệt" &&
    data.scheduleFailures.some(
      (f) =>
        f.code === p.source.code &&
        data.products.some((x) => x.code === f.code && x.url === f.url),
    )
  )
    return "Cần kiểm tra nguồn";
  return status;
}
export function reviewQueue(data: Data, now: number) {
  return data.posts
    .filter((p) => p.completed === undefined)
    .map((post) => ({ post, status: reviewStatus(data, post, now) }))
    .filter((r) => pendingStates.some((s) => s === r.status))
    .sort((a, b) => a.post.at - b.post.at);
}
export function approveSchedule(data: Data, post: Post, now: number) {
  if (
    !data.posts.includes(post) ||
    reviewStatus(data, post, now) !== "Chờ duyệt"
  )
    throw Error("Lịch chưa đủ điều kiện. Kiểm tra lại bài và nguồn hàng.");
  if (post.at <= now) throw Error("Đã đến giờ. Mở lịch để chọn giờ mới.");
  return data.posts.map((p) => (p === post ? { ...p, approved: true } : p));
}
export function todayWork(data: Data, now: number, groups = daily(data, now)) {
  const [customers, , drafts, tasks] = groups;
  const posts = data.posts
    .filter((p) => p.completed === undefined && today(p.at) <= today(now))
    .sort((a, b) => a.at - b.at)
    .map((p) => ({
      page: 6,
      id: p.id,
      title: p.channel + " · " + p.source.name,
      detail:
        new Date(p.at).toLocaleString("vi-VN", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }) +
        " · " +
        reviewStatus(data, p, now),
    }));
  return [...customers, ...posts, ...tasks, ...drafts];
}
