import { test, expect } from "vitest";
import { seed } from "./seed";
import { schema, assign } from "./model";
import { simulation } from "./services";
test("Sao lưu và khôi phục dữ liệu mẫu", () => {
  const data = seed();
  expect(data.products).toHaveLength(20);
  expect(data.agents).toHaveLength(7);
  expect(schema.parse(JSON.parse(JSON.stringify(data)))).toEqual(data);
  expect(data.products.every((x) => !x.url)).toBe(true);
});
test("Từ chối mã trùng và nhiệm vụ không có nhân viên", () => {
  const data = seed();
  data.tasks[0].agent = 7;
  expect(schema.safeParse(data).success).toBe(false);
  data.tasks = [];
  data.products.push(data.products[0]);
  expect(schema.safeParse(data).success).toBe(false);
});
test("Chặn liên kết nguy hiểm", () => {
  const data = seed();
  data.products[0].url = "javascript:alert(1)";
  expect(schema.safeParse(data).success).toBe(false);
});
test("Ưu tiên mã và trả đúng liên kết", () => {
  const { products } = seed();
  products[1].url = "https://example.org/test";
  expect(simulation.recommend("tai nghe sp002", products)).toEqual([
    products[1],
  ]);
  expect(simulation.recommend("sp999", products)).toEqual([]);
});
test("Tư vấn không dấu và hỏi lại khi thiếu thông tin", () => {
  const { products } = seed();
  expect(simulation.recommend("toi can tai nghe", products)[0].code).toBe(
    "SP001",
  );
  expect(simulation.recommend("xin chào", products)).toEqual([]);
});
test("Phân công theo nội dung", () => {
  expect(assign("Viết bài quảng cáo")).toBe(3);
  expect(assign("Tư vấn khách hàng")).toBe(5);
  expect(assign("Tìm xu hướng")).toBe(1);
});
import { assess } from "./research";
import { advise } from "./services";
test("Điểm tối đa và tháng thiếu dữ liệu", () => {
  const r = {
    supplier: "A",
    before: 500,
    now: 1000,
    commission: 25,
    trust: 100,
    competition: 0,
    creative: 100,
    sample: true,
  };
  expect(assess(r).total).toBe(100);
  expect(assess({ ...r, before: 0 }).total).toBe(80);
  expect(assess({ ...r, competition: 100 }).total).toBe(90);
});
test("Đọc bản cũ thiếu nguồn và giữ kết quả mới", () => {
  const old = seed();
  delete old.products[0].origin;
  const next = schema.parse(old);
  next.tasks[0].review = "Đã duyệt";
  expect(schema.parse(next)).toEqual(next);
});
test("Hỏi tiếp, so sánh và đổi ngân sách", () => {
  const products = seed().products;
  const first = advise("SP001", products).matches;
  expect(advise("xin link", products, first).matches).toEqual(first);
  expect(advise("so sánh SP002", products, first).reply).toContain("130.000");
  const cheaper = advise("đắt quá", products, first).matches;
  expect(cheaper.length).toBeGreaterThan(0);
  expect(cheaper.every((p) => p.price < first[0].price)).toBe(true);
});
