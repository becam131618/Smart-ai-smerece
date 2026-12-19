import { expect, test } from "vitest";
import {
  customer,
  order,
  report,
  due,
  removeCustomer,
  states,
} from "./business";
import { seed } from "./seed";
import { schema } from "./model";
const c = customer.parse({
  id: "1",
  name: "A",
  phase: "Mới",
  follow: "2026-01-15",
  interest: "SP001",
  need: "",
  notes: [],
  contact: "",
});
const o = order.parse({
  ref: "A1",
  date: "2026-01-01",
  item: "A",
  status: "Hoàn tất",
  customerId: "1",
  amount: 200000,
  commission: 10000,
});
test("Nhắc đúng ngày và dừng khi ngừng chăm sóc", () => {
  expect(due(c, "2026-01-14")).toBe(false);
  expect(due(c, "2026-01-15")).toBe(true);
  expect(due({ ...c, phase: "Ngừng chăm sóc" }, "2026-02-01")).toBe(false);
  expect(due({ ...c, follow: "" }, "2026-01-15")).toBe(false);
});
test("Chỉ cộng đơn hoàn tất trong kỳ", () => {
  const rows = states.map((status) => ({
    ...o,
    kind: "Affiliate" as const,
    ref: status,
    status,
  }));
  const stats = report([...rows, { ...o, date: "2026-02-01" }], "2026-01");
  expect(stats.rows).toHaveLength(4);
  expect(stats).toMatchObject({
    count: 1,
    amount: 200000,
    commission: 10000,
    items: [["A", 200000]],
  });
  expect(report(seed().orders, "").amount).toBe(0);
});
test("Xóa khách giữ số liệu và không còn tham chiếu hồ sơ", () => {
  const data = { ...seed(), orders: [o], customers: [c] };
  const next = schema.parse({ ...data, ...removeCustomer(data, c.id) });
  expect(next.customers).toEqual([]);
  expect(next.orders).toEqual([{ ...o, customerId: "" }]);
});
test("Kiểm tra dữ liệu sao lưu mới và cũ", () => {
  const data = { ...seed(), orders: [o], customers: [c] };
  expect(schema.parse(JSON.parse(JSON.stringify(data)))).toEqual(data);
  expect(
    schema.parse({ ...seed(), orders: undefined, customers: undefined }),
  ).toMatchObject({ orders: [], customers: [] });
  expect(
    schema.safeParse({ ...data, orders: [o, { ...o, ref: "a1" }] }).success,
  ).toBe(false);
  expect(schema.safeParse({ ...data, customers: [] }).success).toBe(false);
  expect(order.safeParse({ ...o, commission: 300000 }).success).toBe(false);
});
test("Hoa hồng đơn cũ chưa phân loại không tính vào báo cáo và tài chính", async () => {
  const { finances } = await import("./finance");
  const old = schema.parse({ ...seed(), customers: [c], orders: [o] }).orders;
  expect(report(old, "").commission).toBe(0);
  expect(finances(old, [], "").affiliate).toBe(0);
  expect(report([{ ...o, kind: "Affiliate" }], "").commission).toBe(10000);
});
