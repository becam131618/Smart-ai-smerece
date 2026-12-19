import { test, expect } from "vitest";
import { previewOrders, mergeOrders, orderTemplate } from "./shopeeOrders";
import { finances } from "./finance";
import { seed } from "./seed";
import { schema } from "./model";
import type { Order } from "./business";
const day = "2026-04-30";
const line = "a01,25/04/2026,Áo,100000,12500,Chờ xác nhận,12,34";
const stock = [
  {
    name: "Áo xanh",
    category: "Thời trang",
    price: 99000,
    url: "https://shopee.vn/product/12/34",
    code: "SKU1",
  },
];
function parse(rows: string, orders: Order[] = []) {
  return previewOrders(orderTemplate + "\n" + rows, stock, orders, day);
}
const done = line.replace("Chờ xác nhận", "Hoàn tất");
test("Nhập theo mã shop và mặt hàng, không lấy giá kho hoặc ghi tiền đã nhận", () => {
  const rows = parse(line + "\n" + done.replace("a01", "B02"));
  const orders = mergeOrders([], rows);
  expect(orders[0]).toMatchObject({
    ref: "A01",
    date: "2026-04-25",
    source: "Shopee CSV",
    item: "SKU1 · Áo xanh",
    amount: 100000,
    paid: false,
  });
  expect(finances(orders, [], "2026-04")).toMatchObject({
    affiliate: 12500,
    direct: 0,
    paid: 0,
    missing: 2,
    profit: null,
  });
  expect(
    schema.parse({ ...seed(), orders: JSON.parse(JSON.stringify(orders)) })
      .orders,
  ).toEqual(orders);
  expect(
    schema.parse({ ...seed(), orders: [{ ...orders[0], source: undefined }] })
      .orders[0].source,
  ).toBeUndefined();
});
test("Đọc tệp tiếng Anh, chỉ dùng trạng thái hoa hồng, bỏ thông tin khách", () => {
  const csv =
    "Order ID;Order Time;Product Name;Order Amount;Commission;Commission Status;Phone\nID123;2026-04-25 13:50:00;Áo;100000;1234;Approved;PRIVATE";
  const rows = previewOrders(csv, [], [], day);
  expect(rows[0].next?.status).toBe("Hoàn tất");
  expect(JSON.stringify(rows)).not.toContain("PRIVATE");
  expect(() =>
    previewOrders(
      csv.replace("Commission Status", "Order Status"),
      [],
      [],
      day,
    ),
  ).toThrow();
  expect(() =>
    previewOrders(csv.replace("Phone", "Net Commission"), [], [], day),
  ).toThrow();
});
test("Chặn toàn bộ đơn nhiều dòng, bỏ số mơ hồ, ngày lỗi và trạng thái lạ", () => {
  const rows = parse([line, line.replace("a01", "A01")].join("\n"));
  expect(rows.every((r) => r.issue?.includes("lặp"))).toBe(true);
  for (const change of ["10.000", "-5", "100001", "", "1e3", "12%"]) {
    expect(parse(line.replace("12500", change))[0].next).toBeUndefined();
  }
  for (const bad of [
    line.replace("25/04", "31/04"),
    line.replace("25/04", "25/05"),
    line.replace("Chờ xác nhận", "Đã giao"),
    line.replace("12,34", "12,"),
  ])
    expect(parse(bad)[0].issue).toBeTruthy();
});
test("Đối soát cùng mã giữ chi phí và khách, không cộng hai lần", () => {
  const old = { ...parse(line)[0].next!, customerId: "KH1", cost: 7000 };
  const updates = parse(done, [old]);
  const orders = mergeOrders([old], updates);
  expect(orders).toHaveLength(1);
  expect(orders[0]).toMatchObject({
    customerId: "KH1",
    cost: 7000,
    status: "Hoàn tất",
    paid: false,
  });
  expect(parse(done, orders)[0].next).toBeUndefined();
  const refunded = mergeOrders(
    orders,
    parse(done.replace("Hoàn tất", "Hoàn trả"), orders),
  );
  expect(finances(refunded, [], "").affiliate).toBe(0);
  expect(parse(done, refunded)[0].next).toBeUndefined();
  expect(() => mergeOrders([{ ...old, cost: 4000 }], updates)).toThrow();
});
test("Không ghi đè đơn thủ công, đã nhận tiền hoặc xung đột", () => {
  const old = parse(done)[0].next!;
  for (const patch of [
    { source: undefined },
    { paid: true },
    { amount: 120000 },
    { item: "Khác" },
  ]) {
    expect(
      parse(done.replace("12500", "15500"), [{ ...old, ...patch }])[0].next,
    ).toBeUndefined();
  }
  expect(parse(line, [old])[0].next).toBeUndefined();
  expect(() => mergeOrders([], [])).toThrow();
  expect(() => mergeOrders([], parse(line).concat(parse(line)))).toThrow();
});
test("Khớp cột thủ công khi có nhiều cột tiền, không cho dùng lại cùng cột", async () => {
  const { readReport } = await import("./shopeeOrders");
  const file = readReport(
    orderTemplate + ",Net Commission\n" + done + ",11250",
  );
  expect(file.fields.commission).toBe("");
  expect(() => previewOrders(file, stock, [], day)).toThrow();
  file.fields.commission = file.fields.amount;
  expect(() => previewOrders(file, stock, [], day)).toThrow();
  file.fields.commission = "net commission";
  expect(previewOrders(file, stock, [], day)[0].next?.commission).toBe(11250);
});
