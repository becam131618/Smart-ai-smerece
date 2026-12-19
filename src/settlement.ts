import type { Order } from "./business";
import { readCSV } from "./catalog";

export const stages = {
  pending: "Chờ duyệt",
  unpaid: "Chờ thanh toán",
  paid: "Đã nhận đủ",
  excluded: "Hủy hoặc hoàn",
  zero: "Không có hoa hồng",
};
export type Stage = keyof typeof stages;
export function stage(o: Order): Stage | undefined {
  if (o.kind !== "Affiliate") return;
  if (o.status === "Chờ xác nhận") return "pending";
  if (o.status !== "Hoàn tất") return "excluded";
  if (!o.commission) return "zero";
  return o.paid ? "paid" : "unpaid";
}

export function settlement(rows: Order[]) {
  return (Object.keys(stages) as Stage[]).map((key) => {
    const orders = rows.filter((o) => stage(o) === key);
    return {
      key,
      label: stages[key],
      orders,
      total: orders.reduce((sum, o) => sum + o.commission, 0),
    };
  });
}

export type Receipt = {
  ref: string;
  amount?: number;
  order?: Order;
  issue?: string;
};
export function reconcile(text: string, orders: Order[]): Receipt[] {
  const rows = readCSV(text);
  if (!rows.length || rows.length > 1000)
    throw Error("Cần 1–1.000 dòng đối soát.");
  const keys = Object.keys(rows[0]);
  if (
    keys.length !== 2 ||
    !keys.includes("ma don hang") ||
    !keys.includes("hoa hong thuc nhan")
  )
    throw Error("Chỉ dùng hai cột Mã đơn hàng và Hoa hồng thực nhận.");
  const refs = rows.map((row) => row["ma don hang"].toUpperCase());
  const seen = new Set<string>(),
    repeated = new Set<string>();
  for (const ref of refs) {
    if (seen.has(ref)) repeated.add(ref);
    seen.add(ref);
  }
  const ledger = new Map(orders.map((o) => [o.ref, o]));
  return rows.map((row, i) => {
    const ref = refs[i],
      raw = row["hoa hong thuc nhan"];
    if (!/^[A-Z0-9][A-Z0-9_-]{0,79}$/.test(ref))
      return { ref: "Dòng " + (i + 2), issue: "Mã đơn không hợp lệ" };
    if (repeated.has(ref)) return { ref, issue: "Mã lặp trong tệp" };
    const amount = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(amount) || amount <= 0)
      return { ref, issue: "Cần số đồng nguyên dương" };
    const order = ledger.get(ref);
    const result = { ref, amount, order };
    if (!order) return { ...result, issue: "Không tìm thấy trong sổ" };
    const state = stage(order);
    if (!state) return { ...result, issue: "Không phải đơn Affiliate" };
    if (order.commission !== amount)
      return { ...result, issue: "Lệch số tiền" };
    if (state !== "unpaid") return { ...result, issue: stages[state] };
    return result;
  });
}

export function confirmReceipts(orders: Order[], picked: Receipt[]) {
  if (!picked.length) throw Error("Chọn ít nhất một đơn khớp.");
  const ledger = new Map(orders.map((o) => [o.ref, o]));
  const refs = new Set<string>();
  let total = 0;
  for (const r of picked) {
    const o = ledger.get(r.ref);
    if (
      !o ||
      o !== r.order ||
      r.issue ||
      refs.has(r.ref) ||
      stage(o) !== "unpaid" ||
      o.commission !== r.amount
    )
      throw Error("Sổ hoặc lựa chọn đã thay đổi. Hãy đọc lại tệp.");
    refs.add(r.ref);
    total += o.commission;
  }
  if (!Number.isSafeInteger(total)) throw Error("Tổng quá lớn. Hãy tách tệp.");
  return {
    total,
    orders: orders.map((o) => (refs.has(o.ref) ? { ...o, paid: true } : o)),
  };
}
