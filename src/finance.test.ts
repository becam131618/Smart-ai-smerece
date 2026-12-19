import { test, expect } from "vitest";
import { expense, finances } from "./finance";
import { order } from "./business";
import { schema } from "./model";
import { seed } from "./seed";
const sale = order.parse({
  ref: "A",
  item: "Đèn",
  customerId: "",
  date: "2026-02-02",
  amount: 100000,
  commission: 10000,
  kind: "Affiliate",
  status: "Hoàn tất",
  cost: 1000,
});
const ad = { id: "1", date: "2026-02-01", label: "Quảng cáo", amount: 9000 };
test("Tách giá trị đơn, hoa hồng và chi phí theo tháng", () => {
  const direct = order.parse({
    ...sale,
    ref: "B",
    commission: 0,
    kind: "Bán trực tiếp",
    cost: 70000,
  });
  const rows = [
    sale,
    direct,
    { ...sale, ref: "C", paid: true },
    { ...sale, date: "2026-03-01" },
  ];
  expect(
    finances(rows, [ad, { ...ad, date: "2026-03-01" }], "2026-02"),
  ).toMatchObject({
    direct: 100000,
    affiliate: 20000,
    paid: 10000,
    unpaid: 10000,
    fees: 72000,
    overhead: 9000,
    profit: 39000,
  });
});
test("Đơn chưa hoàn tất chỉ tính chi phí và không được đánh dấu nhận tiền", () => {
  for (const status of ["Đã hủy", "Hoàn trả", "Chờ xác nhận"] as const) {
    expect(finances([{ ...sale, status }], [ad], "").profit).toBe(-10000);
    expect(order.safeParse({ ...sale, status, paid: true }).success).toBe(
      false,
    );
  }
  expect(order.safeParse({ ...sale, kind: "Bán trực tiếp" }).success).toBe(
    false,
  );
  expect(expense.safeParse({ ...ad, amount: -1 }).success).toBe(false);
});
test("Dữ liệu cũ không tự suy diễn lợi nhuận, bảo toàn khi sao lưu", () => {
  const old = schema.parse({
    ...seed(),
    orders: [{ ...sale, kind: undefined, cost: undefined }],
    expenses: undefined,
  });
  expect(finances(old.orders, old.expenses, "")).toMatchObject({
    unknown: 1,
    missing: 1,
    profit: null,
  });
  const next = { ...seed(), orders: [sale], expenses: [ad] };
  expect(schema.parse(JSON.parse(JSON.stringify(next)))).toEqual(next);
  expect(schema.safeParse({ ...next, expenses: [ad, ad] }).success).toBe(false);
});
