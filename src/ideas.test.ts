import { expect, test } from "vitest";
import { seed } from "./seed";
import { schema } from "./model";
import { ideas } from "./ideas";
test("Kho mẫu chỉ cho chọn thử và bản sao cũ chưa có thương hiệu", () => {
  expect(ideas(seed().products).demo).toBe(true);
  expect(schema.parse({ ...seed(), brand: undefined }).brand).toBeNull();
});
test("Loại mẫu, gom nhóm và ưu tiên ngành đã chấm", () => {
  const [a, b] = seed().products;
  const real = { ...a, origin: "Tự nhập" as const };
  const research = {
    supplier: "Shop",
    before: 100,
    now: 150,
    commission: 10,
    trust: 80,
    competition: 10,
    creative: 60,
    sample: false,
  };
  const { demo, rows } = ideas([
    a,
    real,
    { ...b, origin: "Danh mục", category: "Gia dụng", research },
    { ...real, category: "gia dung" },
    { ...real, research: { ...research, sample: true } },
  ]);
  expect(demo).toBe(false);
  expect(rows.map((r) => [r.category, r.items.length, r.count])).toEqual([
    ["Gia dụng", 2, 1],
    ["Công nghệ", 1, 0],
  ]);
});
