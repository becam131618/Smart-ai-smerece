import { expect, test } from "vitest";
import { campaignMetrics, campaignProducts } from "./campaignMetrics";
import { today, order, type Order } from "./business";
import { itemKey } from "./orderIdentity";
import { schema, type Product } from "./model";
import { seed } from "./seed";
import { previewOrders, orderTemplate } from "./shopeeOrders";
function stock(id: number): Product {
  const url = "https://shopee.vn/product/12/" + id;
  return {
    code: "P" + id,
    name: "Đèn " + id,
    url,
    category: "Đèn",
    price: 100000,
    affiliate: { network: "Shopee", rate: 10, url: url + "?ref=test" },
  };
}
const a = stock(34),
  b = stock(35);
function sale(ref: string, extra: Partial<Order> = {}): Order {
  return {
    ref,
    item: itemKey(a),
    date: today(),
    customerId: "",
    cost: 2000,
    amount: 100000,
    commission: 12000,
    paid: true,
    status: "Hoàn tất",
    kind: "Affiliate",
    campaignCode: "Fb-1",
    ...extra,
  };
}
test("Tách mã phân biệt hoa thường, loại hàng mẫu và bán trực tiếp", () => {
  const sample = seed().products[0];
  const result = campaignMetrics(
    [
      sale("A"),
      sale("B", { campaignCode: "fb-1" }),
      sale("C", { item: itemKey(sample) }),
      sale("D", { campaignCode: undefined }),
      sale("E", {
        kind: "Bán trực tiếp",
        commission: 0,
        paid: false,
        campaignCode: undefined,
      }),
    ],
    [a, sample],
  );
  expect(result.campaigns).toHaveLength(2);
  expect(result.missing.map((o) => o.ref)).toEqual(["D"]);
  expect(result.samples).toBe(1);
  expect(result.campaigns[0].average).toBeNull();
});
test("Trừ chi phí đơn hủy và chỉ so khi đủ chi phí, hết chờ, nhận đủ", () => {
  const metrics = (patch: Partial<Order>) =>
    campaignMetrics([sale("1"), sale("2"), sale("3", patch)], [a]).campaigns[0];
  expect(metrics({ status: "Đã hủy", paid: false })).toMatchObject({
    net: 18000,
    average: 6000,
    excluded: 1,
  });
  for (const patch of [
    { paid: false },
    { cost: undefined },
    { status: "Chờ xác nhận" as const, paid: false },
  ])
    expect(metrics(patch).average).toBeNull();
});
test("Chỉ thay thế bằng hàng cùng nhóm có mã khớp và hoa hồng đã nhận", () => {
  const run = (p: Product, paid = true) => {
    const orders = [1, 2, 3].flatMap((i) => [
      sale("A" + i, { paid: false, status: "Hoàn trả" }),
      sale("B" + i, { item: itemKey(p), paid }),
    ]);
    const products = [a, p];
    return campaignProducts(
      campaignMetrics(orders, products).campaigns[0],
      products,
      Date.now(),
    ).find((r) => r.product?.code === a.code)?.alternative;
  };
  expect(run(b)).toEqual(b);
  expect(run(b, false)).toBeUndefined();
  expect(run({ ...b, category: "Khác" })).toBeUndefined();
  expect(run({ ...b, affiliate: a.affiliate })).toBeUndefined();
});
test("Khôi phục đơn cũ và lưu mã mới qua sao lưu", () => {
  const old = sale("A", { campaignCode: undefined });
  const data = schema.parse(
    JSON.parse(JSON.stringify({ ...seed(), orders: [old, sale("B")] })),
  );
  expect(data.orders.map((o) => o.campaignCode)).toEqual([undefined, "Fb-1"]);
  expect(order.safeParse(sale("X", { campaignCode: "=1" })).success).toBe(
    false,
  );
});
test("CSV bổ sung và bảo toàn mã, từ chối ghi đè mã khác", () => {
  const parse = (code: string, orders: Order[] = [], status = "Chờ xác nhận") =>
    previewOrders(
      orderTemplate +
        ",Mã chiến dịch\nA01,25/04/2026,Đèn,100000,12000," +
        status +
        ",12,34," +
        code,
      [a],
      orders,
      "2026-05-01",
    )[0];
  const old = parse("").next!;
  const tagged = parse("Fb-1", [old]).next!;
  expect(tagged.campaignCode).toBe("Fb-1");
  expect(parse("", [tagged], "Hoàn tất").next?.campaignCode).toBe("Fb-1");
  expect(parse("TT", [tagged]).issue).toContain("Khác mã");
  expect(parse("=1").next).toBeUndefined();
});
