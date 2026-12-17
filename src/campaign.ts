import { compose } from "./content";
import type { Product, Draft, Post } from "./model";
const formats = [
  "Bài Facebook",
  "Kịch bản TikTok",
  "YouTube Shorts",
  "Tư vấn khách hàng",
] as const;
export function bundle(
  p: Product,
  start: number,
  feature: string,
  audience: string,
) {
  if (!Number.isFinite(start) || start < 0 || start > 253402000000000)
    throw Error("Kiểm tra ngày bắt đầu.");
  const drafts = formats.map((f) => compose(p, f, feature, audience));
  if (drafts.some((d) => /https?:\/\//i.test(d.body)))
    throw Error("Bỏ URL khỏi tên hoặc nội dung. Liên kết lấy từ kho.");
  const campaign = { id: drafts[0].id, start };
  return drafts.map((d) => ({ ...d, campaign }));
}
export function slot(d: Draft) {
  if (!d.campaign) return;
  const channels: Post["channel"][] = ["Facebook", "TikTok", "YouTube Shorts"];
  const offset = formats.findIndex((f) => f === d.format);
  if (offset < 0 || offset >= channels.length) return;
  const date = new Date(d.campaign.start);
  date.setDate(date.getDate() + offset);
  return { channel: channels[offset], at: date.getTime() };
}
