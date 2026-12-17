import type { Product } from "./model";
import { assess } from "./research";
export function briefing(products: Product[], sample: boolean, cost: number) {
  const pool = products.filter(
    (p) => Boolean(p.origin === "Mẫu" || p.research?.sample) === sample,
  );
  const ranked = pool
    .map((p) => {
      const r = p.research;
      const rating = r ? assess(r) : null;
      const rate = p.affiliate?.rate ?? r?.commission ?? p.feedCommission;
      const source = p.affiliate
        ? "liên kết đã nhập"
        : r
          ? "phiếu chấm"
          : "danh mục";
      const gross =
        rate === undefined ? null : Math.round((p.price * rate) / 100);
      const balance = gross === null ? null : gross - cost;
      const idea =
        r && r.competition >= 60
          ? "So sánh hai lựa chọn cùng tầm giá và chỉ ra điểm khác biệt."
          : "Minh họa cách dùng và một điều cần kiểm tra trước khi mua.";
      return { p, rating, source, rate, gross, balance, idea };
    })
    .sort(
      (a, b) =>
        (b.rating?.total ?? -1) - (a.rating?.total ?? -1) ||
        (b.gross ?? -1) - (a.gross ?? -1),
    );
  return {
    total: pool.length,
    scored: ranked.filter((x) => x.rating).length,
    top: ranked.slice(0, 3),
  };
}
