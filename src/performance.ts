import type { Order } from "./business";
import { finances } from "./finance";
import { purchase, type Product } from "./model";

export const vnd = (n: number) => n.toLocaleString("vi-VN") + " ₫";
export const itemKey = (p: Product) => p.code + " · " + p.name;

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
  function advice() {
    if (!product)
      return [
        "Đối chiếu kho",
        "Chưa khớp cả mã và tên. Mở đơn để chọn đúng sản phẩm.",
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
    decision,
    reason,
  };
}

export function performanceByProduct(
  orders: Order[],
  products: Product[],
  now: number,
) {
  const catalog = new Map(products.map((p) => [itemKey(p), p]));
  const groups = new Map<string, Order[]>();
  for (const o of orders) {
    if (o.kind !== "Affiliate") continue;
    const group = groups.get(o.item);
    if (group) group.push(o);
    else groups.set(o.item, [o]);
  }
  return Array.from(groups, ([item, rows]) =>
    analyze(item, rows, catalog.get(item), now),
  ).sort((a, b) => b.affiliate - a.affiliate);
}

export function performanceNote(
  orders: Order[],
  product: Product,
  now: number,
) {
  const [r] = performanceByProduct(
    orders.filter((o) => o.item === itemKey(product)),
    [product],
    now,
  );
  const title = "\nSổ Affiliate khi nhận việc · tất cả các tháng · ";
  if (!r) return title + "Chưa có đơn khớp mã và tên để đánh giá.";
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
    r.decision +
    " · " +
    r.reason
  );
}
