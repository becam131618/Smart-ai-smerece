import { expect, test } from "vitest";
import { launch } from "./launch";
import { seed } from "./seed";
import { schema } from "./model";
import { daily } from "./daily";
test("Kế hoạch qua năm mới và ngày đã hoàn thành", () => {
  const brand = {
    name: "Test",
    category: "Gia dụng",
    demo: true,
    plan: { start: "2026-12-31", done: [1] },
  };
  const rows = launch(brand, "2027-01-01");
  expect(rows).toHaveLength(30);
  expect(rows.filter((r) => r.due && !r.done).map((r) => r.n)).toEqual([2]);
  const data = schema.parse({ ...seed(), brand });
  expect(daily(data, new Date(2027, 0, 1, 12).getTime())[3][0].page).toBe(5);
  expect(launch({ ...brand, plan: undefined }, "2027-01-01")).toEqual([]);
});
