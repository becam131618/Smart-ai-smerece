import { expect, test } from "vitest";
import { seed } from "./seed";
import { compose } from "./content";
import { agenda } from "./morning";
import { daily } from "./daily";
import { businessAlerts } from "./businessAlerts";
import type { Data } from "./model";
const now = new Date(2026, 4, 21, 23, 30).getTime();
const p = {
  code: "SKU",
  name: "Đèn",
  category: "Gia dụng",
  url: "https://shopee.vn/product/1/2",
  price: 125000,
};
function setup() {
  const data = seed();
  data.products.push(p);
  const source = { ...compose(p, "Bài Facebook", "", ""), approved: true };
  data.drafts = [source];
  data.posts = [1, 24, 25].map((n) => ({
    id: String(n),
    channel: "Facebook",
    source,
    at: now + n * 3600000,
    approved: true,
  }));
  return data;
}
function rows(data: Data) {
  return businessAlerts(data, agenda(data, daily(data, now), now).list, now);
}
const check = {
  code: p.code,
  url: p.url,
  checked: now,
  stock: "in" as const,
  price: p.price,
  archive: false,
};
test("Qua nửa đêm vẫn nhắc đúng 24 giờ và gom nguồn một lần", () => {
  const data = setup();
  const alerts = rows(data);
  expect(alerts.map((r) => r.target)).toEqual(["1", "1", "24"]);
  expect(alerts[0]).toMatchObject({
    code: p.code,
    label: "Đèn · 2 lịch",
    page: 6,
  });
  data.scheduleChecks = [check];
  expect(rows(data).map((r) => r.group)).toEqual(["Lịch đăng", "Lịch đăng"]);
  for (const change of [
    { checked: now - 86400000 },
    { archive: true },
    { stock: "unknown" as const },
  ]) {
    data.scheduleChecks = [{ ...check, ...change }];
    expect(rows(data)[0].group).toBe("Nguồn hàng");
  }
});
test("Lịch bị chặn không yêu cầu duyệt hoặc chạy, bỏ lịch đã hoàn thành", () => {
  const data = setup();
  data.posts[0].completed = now;
  data.scheduleChecks = [{ ...check, stock: "out" }];
  const list = agenda(data, daily(data, now), now).list;
  expect(list.every((r) => r.label === "Kiểm tra nguồn trước khi đăng")).toBe(
    true,
  );
  expect(rows(data)).toHaveLength(1);
  expect(rows(data)[0]).toMatchObject({
    target: "24",
    label: "Đèn · 2 lịch",
    rank: 0,
  });
  expect(rows(data)[0].detail).toContain("hết hàng");
});
test("Ưu tiên hạn giá kể cả khi lịch gần nhất chỉ thiếu xác nhận tồn kho", () => {
  const data = setup();
  data.scheduleChecks = [
    { ...check, stock: "unknown", until: data.posts[1].at },
  ];
  const alerts = rows(data);
  expect(alerts[0].target).toBe("24");
  expect(alerts[0].detail).toContain("hết hiệu lực");
  expect(alerts[1].target).toBe("1");
});
test("Nhiệm vụ cần duyệt chỉ xuất hiện một lần, bỏ kết quả đã duyệt", () => {
  const data = seed();
  data.tasks[0].result = "Đã nghiên cứu";
  expect(rows(data)).toMatchObject([
    { group: "Công việc", page: 1, target: data.tasks[0].id },
  ]);
  data.tasks[0].review = "Đã duyệt";
  expect(rows(data)).toEqual([]);
});
