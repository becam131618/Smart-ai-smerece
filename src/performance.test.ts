import { scopedOrders } from "./productFlow";
import { today } from "./business";
import { expect, test } from "vitest";
import type { Order } from "./business";
import { seed } from "./seed";
import type { Product } from "./model";
import { itemKey, performanceByProduct, performanceNote } from "./performance";
import { handoff, planTeam, teamState } from "./handoff";

const p: Product = {
  ...seed().products[0],
  origin: "Danh mục",
  research: undefined,
  affiliate: { network: "Shopee", rate: 10, url: "https://example.org/offer" },
};
function sale(ref: string, patch: Partial<Order> = {}): Order {
  return {
    ref,
    item: itemKey(p),
    date: today(),
    kind: "Affiliate",
    status: "Hoàn tất",
    amount: 100000,
    commission: 12000,
    cost: 2000,
    customerId: "",
    ...patch,
  };
}
const rows = [sale("ORDER1", { paid: true }), sale("ORDER2"), sale("ORDER3")];
function analyze(orders = rows, product = p) {
  return performanceByProduct(orders, [product], Date.now())[0];
}
test("Chỉ xét đơn Affiliate, phân biệt hoa hồng đã nhận và ghi nhận", () => {
  expect(
    analyze([
      ...rows,
      sale("D", { kind: "Bán trực tiếp", commission: 0 }),
      sale("E", { kind: undefined }),
    ]),
  ).toMatchObject({
    completed: 3,
    affiliate: 36000,
    paid: 12000,
    unpaid: 24000,
    profit: 30000,
    decision: "Tiếp tục",
  });
});
test("Tính cả chi phí hủy và trả, dừng ở mốc 50% hoặc âm", () => {
  expect(
    analyze([
      ...rows.slice(0, 2),
      sale("H", { status: "Đã hủy" }),
      sale("T", { status: "Hoàn trả" }),
    ]),
  ).toMatchObject({
    decision: "Tạm dừng",
    profit: 16000,
    canceled: 1,
    returned: 1,
  });
  expect(analyze([...rows, sale("L", { cost: 60000 })]).decision).toBe(
    "Tạm dừng",
  );
});
test("Không suy diễn khi thiếu chi phí, ít đơn, còn chờ hoặc hòa vốn", () => {
  expect(analyze([...rows, sale("M", { cost: undefined })])).toMatchObject({
    profit: null,
    decision: "Bổ sung chi phí",
  });
  expect(analyze(rows.slice(1)).decision).toBe("Theo dõi");
  expect(
    analyze([...rows, sale("P", { status: "Chờ xác nhận" })]).decision,
  ).toBe("Theo dõi");
  expect(analyze(rows.map((o) => ({ ...o, cost: 12000 }))).decision).toBe(
    "Theo dõi",
  );
});
test("Kiểm tra liên kết và khớp chính xác sản phẩm", () => {
  expect(analyze(rows, { ...p, affiliate: undefined }).decision).toBe(
    "Kiểm tra liên kết",
  );
  expect(
    analyze(rows, {
      ...p,
      shopeeInfo: { checked: 10, ends: 100, source: "API Shopee" },
    }).decision,
  ).toBe("Tạm dừng");
  expect(analyze(rows, { ...p, origin: "Mẫu" }).decision).toBe("Dữ liệu mẫu");
  expect(analyze(rows, { ...p, name: "Đổi tên" }).decision).toBe(
    "Đối chiếu kho",
  );
  expect(
    performanceByProduct(
      [sale("N", { item: p.name }), ...rows],
      [p],
      Date.now(),
    ).map((r) => r.decision),
  ).toEqual(["Tiếp tục", "Đối chiếu kho"]);
});
test("Ghi tóm tắt khi bàn giao cho nhân viên phân tích, không chép mã đơn", async () => {
  const data = seed();
  data.products[0] = p;
  data.orders = rows;
  const plan = await planTeam(p);
  Object.assign(data, handoff(data, plan, { type: "start" }));
  for (let i = 0; i < 6; i++) {
    const { latest } = teamState(data, data.teams[0]);
    Object.assign(
      data,
      handoff(data, plan, { type: "approve", id: latest.id }),
    );
  }
  const { latest } = teamState(data, data.teams[0]);
  expect(latest.result).toContain("sau chi phí đơn 30.000 ₫");
  expect(latest.result).not.toContain("ORDER1");
  expect(performanceNote([], p, 100)).toContain("Chưa có đơn");
});
test("Tách mốc 7 và 30 ngày, chặn dữ liệu cũ và tuần gần nhất bị lỗ", () => {
  const at = new Date(2026, 3, 30, 12).getTime();
  const dated = (day: string, ref: string, cost = 0) =>
    sale(ref, { date: day, cost, paid: false });
  const past = [
    dated("2026-03-31", "OLD"),
    dated("2026-04-01", "A"),
    dated("2026-04-23", "B"),
  ];
  const fresh = [...past, dated("2026-04-24", "C")];
  expect(performanceByProduct(fresh, [p], at)[0].decision).toBe("Tiếp tục");
  expect(performanceNote(fresh, p, at)).toContain("3/3 đơn");
  expect(performanceNote([past[0]], p, at)).toContain("dữ liệu cũ");
  expect(performanceByProduct(past, [p], at)[0].decision).toBe("Theo dõi");
  const loss = [...fresh, dated("2026-04-30", "D", 25000)];
  const result = performanceByProduct(loss, [p], at)[0];
  expect(result.profit).toBeGreaterThan(0);
  expect(result.decision).toBe("Theo dõi");
  expect(result.trend).toContain("tăng 12.000 ₫");
  expect(performanceNote(loss, p, at)).toContain("Theo dõi");
});

test("Báo cáo riêng không nhận đơn mất mã sàn hay đơn trùng tên khác mã", () => {
  const data = seed();
  data.products = [
    p,
    { ...p, code: "KHAC", url: "https://shopee.vn/product/11/22" },
  ];
  data.orders = [
    sale("A"),
    sale("B", { item: itemKey(data.products[1]) }),
    sale("C", { source: "Shopee CSV" }),
  ];
  expect(scopedOrders(data, p.code).map((o) => o.ref)).toEqual(["A"]);
  expect(scopedOrders(data, "KHAC").map((o) => o.ref)).toEqual(["B"]);
  expect(scopedOrders(data, "MISSING")).toHaveLength(0);
});
