import type { Product } from "./model";
import { assess } from "./research";

export const verdicts = ["Đáng thử", "Cần kiểm tra", "Tạm hoãn"] as const;
export type Verdict = (typeof verdicts)[number];

function evaluate(p: Product, cost: number | null) {
  const r = p.research;
  const rating = r ? assess(r) : null;
  const rate = p.affiliate?.rate ?? r?.commission ?? p.feedCommission;
  const source = p.affiliate
    ? "liên kết đã nhập"
    : r
      ? "phiếu chấm"
      : "danh mục";
  const gross = rate === undefined ? null : Math.round((p.price * rate) / 100);
  const balance = gross === null || cost === null ? null : gross - cost;
  const idea =
    r && r.competition >= 60
      ? "So sánh hai lựa chọn cùng tầm giá và chỉ ra điểm khác biệt."
      : "Minh họa cách dùng và một điều cần kiểm tra trước khi mua.";
  const checks: string[] = [];
  const hold = gross === 0 || (balance !== null && balance <= 0);
  if (hold)
    checks.push("Hoa hồng không vượt chi phí. Xem lại tỷ lệ và ngân sách.");
  if (cost === null) checks.push("Nhập chi phí mỗi đơn, kể cả khi bằng 0.");
  if (!r || !rating) checks.push("Bổ sung phiếu chấm để đánh giá nhu cầu.");
  else {
    if (r.commission !== rate)
      checks.push("Tỷ lệ trên phiếu chấm khác liên kết. Kiểm tra lại điểm.");
    if (!r.before)
      checks.push("Thiếu mốc lượt tìm tháng trước để tính tăng trưởng.");
    else if (r.now <= r.before)
      checks.push("Lượt tìm chưa tăng. Kiểm tra thêm một kỳ.");
    if (r.trust < 70)
      checks.push("Kiểm tra đánh giá nhà cung cấp và chính sách đổi trả.");
    if (r.competition >= 60)
      checks.push("Cạnh tranh cao. Tìm điểm khác biệt trước khi thử.");
    if (rating.total < 70) checks.push("Điểm nghiên cứu dưới 70/100.");
  }
  const verdict: Verdict = hold
    ? "Tạm hoãn"
    : checks.length
      ? "Cần kiểm tra"
      : "Đáng thử";
  return { p, rating, rate, source, gross, balance, idea, checks, verdict };
}

export function briefing(
  products: Product[],
  sample: boolean,
  cost: number | null,
  filter?: Verdict,
) {
  const ranked = products
    .filter((p) => Boolean(p.origin === "Mẫu" || p.research?.sample) === sample)
    .map((p) => evaluate(p, cost))
    .sort(
      (a, b) =>
        Number(b.verdict === "Đáng thử") - Number(a.verdict === "Đáng thử") ||
        (b.rating?.total ?? -1) - (a.rating?.total ?? -1) ||
        (b.gross ?? -1) - (a.gross ?? -1),
    );
  const matches = filter ? ranked.filter((x) => x.verdict === filter) : ranked;
  return {
    total: ranked.length,
    scored: ranked.filter((x) => x.rating).length,
    counts: verdicts.map((v) => ranked.filter((x) => x.verdict === v).length),
    matches,
    top: matches.slice(0, 3),
  };
}
