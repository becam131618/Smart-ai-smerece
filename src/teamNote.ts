import {
  purchase,
  type Product,
  type TeamBrief,
  type Data,
  type Team,
} from "./model";
import { current } from "./content";
import { matches } from "./teamWork";
import { hasLink } from "./assist";

const dong = (value: number) => value.toLocaleString("vi-VN") + " ₫";
export function breakEven(p: Product, budget: number, now: number) {
  if (!budget) return "";
  const { expired, affiliate } = purchase(p, now);
  const rate = affiliate?.rate ?? p.feedCommission ?? p.research?.commission;
  if (expired || !rate)
    return "Chưa có tỷ lệ hoa hồng dương còn hiệu lực để tính điểm hòa vốn.";
  const amount = (p.price * rate) / 100;
  const count = Math.ceil(budget / amount);
  if (!Number.isSafeInteger(count))
    return "Chưa đủ dữ liệu để tính điểm hòa vốn.";
  return (
    (affiliate
      ? "Theo tỷ lệ đã gắn. "
      : "Mô phỏng theo tỷ lệ tham khảo, chưa có liên kết tiếp thị. ") +
    "Với chi phí dự kiến " +
    dong(budget) +
    " và tỷ lệ " +
    rate.toLocaleString("vi-VN", { maximumFractionDigits: 6 }) +
    "%, cần ít nhất " +
    count.toLocaleString("vi-VN") +
    " đơn được tính hoa hồng (mỗi đơn một sản phẩm). Ước tính trước giới hạn, hoàn trả và các chi phí khác."
  );
}
export function teamNote(
  i: number,
  p: Product,
  b?: TeamBrief,
  now = Date.now(),
) {
  if (!b) return "";
  const { audience: a, highlight: h, budget } = b;
  const notes = [
    [
      a && "Khách mục tiêu · " + a,
      budget && "Ngân sách dự kiến · " + dong(budget),
    ],
    [
      a &&
        "Đối chiếu phản hồi của nhóm " +
          a +
          " với số liệu toàn thị trường trước khi kết luận.",
    ],
    [h && "Đối chiếu đặc điểm này với đúng phân loại trên trang gốc · " + h],
    [a && "Viết cho " + a + ".", h && "Điểm nhấn · " + h],
    [
      a && "So sánh lượt hỏi mua của nhóm " + a + " trên Facebook và TikTok.",
      budget && "Giới hạn dự kiến · " + dong(budget) + ". Chưa chi tiền.",
    ],
    [
      h && "Điểm bạn đang quan tâm có phải là “" + h + "” không?",
      a && "Nhóm khách cần tư vấn · " + a,
    ],
    [breakEven(p, budget, now)],
  ];
  return notes[i]
    .filter(Boolean)
    .map((t) => "\n" + t)
    .join("");
}
export function approveTeamDraft(
  data: Data,
  team: Team,
  id: string,
  now: number,
) {
  const p = data.products.find((x) => x.code === team.product.code);
  const d = data.drafts.find((x) => x.id === id);
  if (
    !data.teams.includes(team) ||
    !team.drafts.includes(id) ||
    !matches(team, p) ||
    !d ||
    d.approved ||
    !current(d, p) ||
    hasLink(d.body)
  )
    throw Error("Bài đã thay đổi hoặc cần kiểm tra lại trong Xưởng nội dung.");
  return {
    drafts: data.drafts.map((x) =>
      x === d ? { ...d, approved: true, updated: now } : x,
    ),
  };
}
