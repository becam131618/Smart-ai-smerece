import { test, expect } from "vitest";
import { agenda, opportunities } from "./morning";
import { daily } from "./daily";
import { seed } from "./seed";
import { handoff, planTeam } from "./handoff";
import { dailyPicks, snapshotWatch } from "./watch";
import type { Product } from "./model";
const now = Date.parse("2026-08-11T04:00:00Z");
const p: Product = {
  name: "Đèn",
  category: "Nhà cửa",
  code: "A",
  url: "https://shopee.vn/product/1/2",
  price: 120000,
  weeklySales: { previous: 10, current: 18, end: "2026-08-10" },
};
test("Một nhân viên có nhiều việc, ưu tiên sửa và bỏ kết quả đã duyệt", () => {
  const d = seed();
  d.tasks = d.tasks.map((t) => ({ ...t, agent: 1, result: "Bản thử" }));
  d.tasks[0].review = "Đã duyệt";
  d.tasks[3].review = "Từ chối";
  const { list, staff } = agenda(d, daily(d, now), now);
  expect(staff).toHaveLength(1);
  expect(staff[0].rows).toHaveLength(3);
  expect(list[0].label).toBe("Sửa kết quả");
  expect(list[0].detail).toContain(d.agents[1].name);
});
test("Báo đúng bước bị chặn do tạm dừng hoặc thay đổi kho", async () => {
  const d = seed();
  Object.assign(
    d,
    handoff(d, await planTeam(d.products[0]), { type: "start" }),
  );
  d.agents[0].active = false;
  expect(agenda(d, daily(d, now), now).list[0].label).toContain("tạm dừng");
  d.products[0].price++;
  expect(agenda(d, daily(d, now), now).list[0].label).toContain("sản phẩm");
});
test("Chỉ lấy hàng tăng có căn cứ và ưu đãi còn hạn trong kho", () => {
  const d = seed();
  const info = { checked: now, source: "Tệp Shopee" as const };
  for (const bad of [
    { origin: "Mẫu" as const },
    { shopeeInfo: { ...info, rating: 4.4 } },
    { shopeeInfo: { ...info, ends: now } },
    { weeklySales: { ...p.weeklySales!, end: "2026-07-01" } },
  ]) {
    d.products = [{ ...p, ...bad }];
    expect(opportunities(d, undefined, undefined, now).ranked).toHaveLength(0);
  }
  d.products = [p];
  expect(opportunities(d, undefined, undefined, now).ranked[0].p.code).toBe(
    "A",
  );
});
test("Gộp hàng mới và hàng kho, tách sản phẩm đang chờ đối chiếu", () => {
  const d = seed();
  d.products = [p];
  const second = {
    ...p,
    code: "B",
    url: "https://shopee.vn/product/1/3",
    weeklySales: { ...p.weeklySales!, current: 38 },
  };
  for (const delta of [0, 10]) {
    const watch = snapshotWatch(
      { mode: "file", query: "", url: "" },
      [{ p: { ...p, price: p.price + delta } }, { p: second }],
      [],
      now,
    );
    const result = opportunities(
      d,
      watch,
      dailyPicks(watch, d.products, now),
      now,
    );
    expect(result.changes).toBe(delta ? 1 : 0);
    expect(result.ranked.map((r) => r.stock)).toEqual(
      delta ? [false] : [false, true],
    );
    expect(
      opportunities(
        d,
        watch,
        dailyPicks(watch, d.products, now),
        now + 86400000,
      ).ranked.every((r) => r.stock),
    ).toBe(true);
  }
});
