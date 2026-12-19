import { expect, test } from "vitest";
import { order, report } from "./business";
import { settlement, confirmReceipts, reconcile } from "./settlement";
import { finances } from "./finance";
import { schema } from "./model";
import { seed } from "./seed";

const a = order.parse({
  ref: "A",
  item: "Đèn",
  customerId: "",
  date: "2025-05-12",
  amount: 100000,
  commission: 10000,
  kind: "Affiliate",
  status: "Hoàn tất",
  cost: 1000,
});
const all = [
  a,
  { ...a, ref: "B", paid: true },
  { ...a, ref: "C", status: "Chờ xác nhận" as const },
  { ...a, ref: "D", status: "Đã hủy" as const },
  { ...a, ref: "E", status: "Hoàn trả" as const },
  { ...a, ref: "F", commission: 0 },
  { ...a, ref: "G", kind: "Bán trực tiếp" as const, commission: 0 },
  { ...a, ref: "H", kind: undefined },
];
const csv = "Mã đơn hàng,Hoa hồng thực nhận\n";
test("Số dư các nhóm khớp với sổ và không bao gồm đơn chưa phân loại hay bán trực tiếp", () => {
  const rows = report(all, "2025-05");
  expect(
    settlement(rows.rows).map((g) => [g.key, g.orders.length, g.total]),
  ).toEqual([
    ["pending", 1, 10000],
    ["unpaid", 1, 10000],
    ["paid", 1, 10000],
    ["excluded", 2, 20000],
    ["zero", 1, 0],
  ]);
  expect(rows.commission).toBe(20000);
  expect(
    settlement(report(all, "2025-04").rows).every((g) => !g.orders.length),
  ).toBe(true);
});
test("Chỉ ghép đủ tiền, không ghi trùng hoặc tăng thu nhập sau khi nhận", () => {
  const data = schema.parse({ ...seed(), orders: all });
  const file = csv + all.map((o) => o.ref + ",10000").join("\n");
  const rows = reconcile(file, data.orders);
  expect(rows.filter((r) => !r.issue).map((r) => r.ref)).toEqual(["A"]);
  const result = confirmReceipts(data.orders, [rows[0]]);
  expect(result.total).toBe(10000);
  expect(finances(result.orders, [], "")).toMatchObject({
    affiliate: 20000,
    paid: 20000,
    unpaid: 0,
  });
  expect(reconcile(file, result.orders).every((r) => r.issue)).toBe(true);
  expect(data.orders[0].paid).toBeUndefined();
  expect(
    schema.parse(JSON.parse(JSON.stringify({ ...data, orders: result.orders })))
      .orders,
  ).toEqual(result.orders);
});
test("Từ chối cả lô khi sổ đã đổi hoặc cùng mã được chọn hai lần", () => {
  const [r] = reconcile(csv + "A,10000", all);
  for (const picked of [[], [r, r], [r, { ...r, ref: "B" }]])
    expect(() => confirmReceipts(all, picked)).toThrow();
  expect(() => confirmReceipts([{ ...a, commission: 5000 }], [r])).toThrow();
  expect(reconcile(csv + "A,10000\na,10000", all).every((r) => r.issue)).toBe(
    true,
  );
});
test("Loại sai cột, mã lạ, giá trị mơ hồ, số lẻ và tiền về thiếu", () => {
  for (const row of [
    "NEW,10000",
    "A,1e4",
    "A,10.000",
    "A,9000",
    "A,-1",
    "A,0",
    "A,10001",
    "A,9007199254740992",
  ])
    expect(reconcile(csv + row, all)[0].issue).toBeTruthy();
  expect(() => reconcile("Mã đơn hàng,Hoa hồng\nA,10000", all)).toThrow();
  expect(() => reconcile(csv + "A,10000\n".repeat(1001), all)).toThrow();
  expect(
    reconcile("\uFEFFMã đơn hàng;Hoa hồng thực nhận\na;10000", all)[0].order,
  ).toBe(a);
});
