import { test, expect } from "vitest";
import { seed } from "./seed";
import { daily } from "./daily";
import { agenda } from "./morning";
import { businessAlerts } from "./businessAlerts";
import { bundle } from "./campaign";
import { morningReport } from "./morningReport";
import type { Data, Product } from "./model";
const now = Date.parse("2026-06-03T09:00:00+07:00");
const p: Product = {
  code: "A",
  name: "Loa",
  category: "Âm thanh",
  price: 100000,
  url: "https://shopee.vn/product/1/2",
};
function report(data: Data) {
  const { list } = agenda(data, daily(data, now), now);
  return morningReport(data, list, businessAlerts(data, list, now), now);
}
test("Không tính hai lần kết quả và nêu nhân viên tạm dừng", () => {
  const data = seed();
  expect(report(data).actions).toEqual([]);
  data.tasks[0].result = "Đã phân tích";
  data.agents[data.tasks[0].agent].active = false;
  const rows = report(data).actions;
  expect(rows).toHaveLength(1);
  expect(rows[0].detail).toContain("tạm dừng");
});
test("Cùng lịch cần xem nguồn trước, giữ mức khẩn nhất", () => {
  const row = {
    page: 6,
    target: "p",
    label: "Xem",
    detail: "Giờ đăng",
    rank: 1,
  };
  const out = morningReport(
    seed(),
    [],
    [
      { ...row, group: "Lịch đăng" },
      { ...row, rank: 2, group: "Nguồn hàng", code: "A" },
    ],
    now,
  );
  expect(out.urgent).toBe(1);
  expect(out.actions).toMatchObject([
    { group: "Nguồn hàng", code: "A", rank: 1 },
  ]);
});
test("Mở đúng bài đến hạn, gom cảnh báo khi kho đổi giá", () => {
  const data = seed();
  data.products = [p];
  data.drafts = bundle(p, now - 60000, "", "");
  const out = report(data);
  expect(out.actions).toHaveLength(4);
  expect(out.actions[0]).toMatchObject({
    target: data.drafts[0].id,
    page: 4,
    rank: 2,
  });
  expect(out.actions[1].label).toContain("Duyệt bài");
  data.products = [{ ...p, price: 5 }];
  expect(report(data).actions).toMatchObject([
    {
      page: 5,
      target: "campaign:" + data.drafts[0].campaign!.id,
      code: p.code,
    },
  ]);
});
test("Bài đã duyệt chỉ nhắc đặt lịch trong 24 giờ tới", () => {
  const data = seed();
  data.products = [p];
  data.drafts = bundle(p, now + 86400000, "", "").map((d) => ({
    ...d,
    approved: true,
  }));
  expect(report(data).actions).toMatchObject([
    { page: 4, label: "Cần đặt lịch mô phỏng" },
  ]);
});
