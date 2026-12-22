import { scheduleIssue } from "./scheduleCheck";
import type { Data, Draft, Post } from "./model";
import { current, isPrompt, renderDraft } from "./content";

export function available(data: Data, d: Draft) {
  return (
    d.approved &&
    !isPrompt(d) &&
    d.format !== "Tư vấn khách hàng" &&
    current(
      d,
      data.products.find((x) => x.code === d.code),
    )
  );
}
export function currentPost(data: Data, post: Post) {
  const d = data.drafts.find((x) => x.id === post.source.id);
  return (
    !!d &&
    available(data, d) &&
    post.source.approved &&
    d.updated === post.source.updated &&
    d.code === post.source.code &&
    d.format === post.source.format &&
    current(
      post.source,
      data.products.find((p) => p.code === d.code),
    ) &&
    renderDraft(d) === renderDraft(post.source)
  );
}
export function state(data: Data, post: Post, now: number) {
  if (post.completed !== undefined) return "Đã mô phỏng";
  if (!currentPost(data, post)) return "Cần lập lại";
  if (scheduleIssue(data, post, now)) return "Cần kiểm tra nguồn";
  if (!post.approved) return "Chờ duyệt";
  return post.at <= now ? "Đến hạn" : "Đã lên lịch";
}
export function simulate(
  data: Data,
  now: number,
  mode: NonNullable<Post["mode"]>,
  onlyId?: string,
) {
  return data.posts.map((p) =>
    (onlyId === undefined || p.id === onlyId) &&
    state(data, p, now) === "Đến hạn"
      ? { ...p, completed: now, mode }
      : p,
  );
}
export { localTime } from "./time";
export function plan(
  data: Data,
  source: Draft,
  targets: Post["channel"][],
  at: number,
  replace?: string,
) {
  if (
    !available(data, source) ||
    !targets.length ||
    !Number.isFinite(at) ||
    at < 0 ||
    at > 253402300799999
  )
    throw Error("Kiểm tra bản nháp, thời gian và kênh.");
  if (
    replace &&
    !data.posts.some((p) => p.id === replace && p.completed === undefined)
  )
    throw Error("Lịch đã chạy hoặc đã bị xóa. Hãy tạo lịch mới.");
  const rest = data.posts.filter((p) => p.id !== replace);
  if (
    rest.some(
      (p) =>
        p.completed === undefined &&
        targets.includes(p.channel) &&
        Math.floor(p.at / 60000) === Math.floor(at / 60000),
    )
  )
    throw Error("Kênh đã có lịch trong phút này. Chọn giờ khác.");
  return [
    ...targets.map((channel) => ({
      channel,
      source,
      at,
      approved: false,
      id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
    })),
    ...rest,
  ];
}
