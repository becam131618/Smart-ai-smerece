import { today, type Order } from "./business";
import { orderIndex, productId } from "./orderIdentity";
export { itemKey } from "./orderIdentity";
import { finances } from "./finance";
import { purchase, type Product } from "./model";

export const vnd = (n: number) => n.toLocaleString("vi-VN") + " ₫";

function recent(rows: Order[], now: number) {
  const end = today(now);
  const since = (days: number) =>
    new Date(Date.parse(end) - (days - 1) * 86400000)
      .toISOString()
      .slice(0, 10);
  const month = since(30),
    week = since(7),
    prior = since(14);
  const period = rows.filter((o) => o.date >= month && o.date <= end);
  const current = period.filter((o) => o.date >= week);
  const previous = period.filter((o) => o.date >= prior && o.date < week);
  const last = finances(current, [], ""),
    before = finances(previous, [], "");
  const delta = last.affiliate - before.affiliate;
  const trend = !previous.length
    ? "chưa có đơn tuần trước để so sánh"
    : delta === 0
      ? "không đổi"
      : (delta > 0 ? "tăng " : "giảm ") +
        vnd(Math.abs(delta)) +
        " so với 7 ngày trước";
  return {
    period,
    current,
    last,
    text:
      "30 ngày gần nhất · " +
      period.length +
      " đơn. Hoa hồng 7 ngày qua · " +
      vnd(last.affiliate) +
      " · " +
      trend +
      ".",
  };
}

function analyze(
  item: string,
  rows: Order[],
  product: Product | undefined,
  now: number,
) {
  const { affiliate, paid, unpaid, missing, profit } = finances(rows, [], "");
  const count = (status: Order["status"]) =>
    rows.filter((o) => o.status === status).length;
  const completed = count("Hoàn tất"),
    canceled = count("Đã hủy"),
    returned = count("Hoàn trả");
  const pending = rows.length - completed - canceled - returned;
  const sample = product?.origin === "Mẫu" || product?.research?.sample;
  const periods = recent(rows, now);
  function advice() {
    if (!product)
      return [
        "Đối chiếu kho",
        "Chưa xác định được sản phẩm. Kiểm tra mã trên sàn và đường dẫn trong kho.",
      ];
    if (sample)
      return ["Dữ liệu mẫu", "Chỉ xem số liệu, chưa đề xuất quảng bá."];
    const link = purchase(product, now);
    if (link.expired)
      return ["Tạm dừng", "Ưu đãi Shopee đã hết hạn. Kiểm tra lại liên kết."];
    if (missing)
      return [
        "Bổ sung chi phí",
        "Còn thiếu chi phí của " +
          missing +
          " đơn. Nhập 0 nếu không phát sinh.",
      ];
    if (!periods.period.length)
      return [
        "Theo dõi",
        "Không có đơn trong 30 ngày qua. Cần cập nhật dữ liệu.",
      ];
    if (pending)
      return ["Theo dõi", "Chờ xác nhận hết đơn trước khi đánh giá."];
    if (rows.length < 3)
      return ["Theo dõi", "Cần ít nhất 3 đơn đã có kết quả."];
    if ((canceled + returned) * 2 >= rows.length)
      return ["Tạm dừng", "Ít nhất một nửa số đơn đã hủy hoặc hoàn trả."];
    if (profit !== null && profit < 0)
      return ["Tạm dừng", "Chi phí đơn vượt hoa hồng ghi nhận."];
    if (!link.affiliate)
      return [
        "Kiểm tra liên kết",
        "Kho chưa có liên kết Affiliate cho sản phẩm này.",
      ];
    if (
      periods.period.filter((o) => o.status === "Hoàn tất").length < 3 ||
      !periods.current.some((o) => o.status === "Hoàn tất")
    )
      return [
        "Theo dõi",
        "Cần 3 đơn hoàn tất trong 30 ngày, gồm ít nhất 1 đơn trong 7 ngày qua.",
      ];
    const month = finances(periods.period, [], "");
    if (
      (periods.last.profit ?? 0) <= 0 ||
      (month.profit ?? 0) <= 0 ||
      [periods.current, periods.period].some(
        (list) =>
          list.filter((o) => o.status !== "Hoàn tất").length * 2 >= list.length,
      )
    )
      return [
        "Theo dõi",
        "Kết quả sau chi phí chưa dương hoặc tỷ lệ hủy và trả từ 50% trong 7 hoặc 30 ngày qua.",
      ];
    if (completed >= 3 && profit !== null && profit > 0)
      return [
        "Tiếp tục",
        "Có ít nhất 3 đơn hoàn tất, tỷ lệ hủy và trả dưới 50%, hoa hồng vượt chi phí đơn.",
      ];
    return ["Theo dõi", "Cần 3 đơn hoàn tất và hoa hồng cao hơn chi phí đơn."];
  }
  const [decision, reason] = advice();
  return {
    item,
    rows,
    product,
    sample,
    affiliate,
    paid,
    unpaid,
    profit,
    completed,
    canceled,
    returned,
    pending,
    trend: periods.text,
    decision,
    reason,
  };
}

export function performanceByProduct(
  orders: Order[],
  products: Product[],
  now: number,
) {
  const index = orderIndex(products);
  const groups = new Map<string, Order[]>();
  for (const o of orders) {
    if (o.kind !== "Affiliate") continue;
    const stock = index.find(o);
    const key = JSON.stringify([
      o.productId ?? (stock ? productId(stock) : null),
      o.variantId,
      stock || o.productId ? null : index.label(o),
    ]);
    const group = groups.get(key);
    if (group) group.push(o);
    else groups.set(key, [o]);
  }
  return Array.from(groups, ([key, rows]) => ({
    key,
    ...analyze(index.label(rows[0]), rows, index.find(rows[0]), now),
  })).sort((a, b) => b.affiliate - a.affiliate);
}

export function performanceNote(
  orders: Order[],
  product: Product,
  now: number,
  products: Product[] = [product],
) {
  const index = orderIndex(products);
  const matching = orders.filter(
    (o) => o.kind === "Affiliate" && index.find(o)?.code === product.code,
  );
  const title = "\nSổ Affiliate khi nhận việc · 30 ngày qua · ";
  if (!matching.length) return title + "Chưa có đơn khớp sản phẩm để đánh giá.";
  const { period } = recent(matching, now);
  if (!period.length)
    return (
      title + "Theo dõi · Chỉ có dữ liệu cũ. Cần cập nhật trước khi quảng bá."
    );
  const r = analyze(product.name, period, product, now);
  return (
    title +
    r.completed +
    "/" +
    r.rows.length +
    " đơn hoàn tất · hoa hồng " +
    vnd(r.affiliate) +
    " (đã nhận " +
    vnd(r.paid) +
    ") · sau chi phí đơn " +
    (r.profit === null ? "chưa rõ" : vnd(r.profit)) +
    " (chưa trừ chi phí chung).\n" +
    r.trend +
    "\n" +
    r.decision +
    " · " +
    r.reason
  );
}
