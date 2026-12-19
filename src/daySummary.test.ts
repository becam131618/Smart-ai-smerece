import { snapshotWatch } from "./watch";
import { vietnamDay } from "./marketEvidence";
import { expect, test } from "vitest";
import { seed } from "./seed";
import { daySummary } from "./daySummary";
import { compose } from "./content";
import { plan } from "./schedule";
import { order, today } from "./business";
import type { Product } from "./model";
const now = new Date(2026, 7, 12, 12).getTime();
const p: Product = {
  code: "DEN",
  name: "Đèn",
  category: "Nhà",
  price: 120000,
  weeklySales: { end: vietnamDay(now - 86400000), previous: 10, current: 20 },
  url: "https://shopee.vn/product/1/2",
  affiliate: {
    network: "Shopee",
    url: "https://shopee.vn/den-i.1.2?ref=test",
    rate: 8,
  },
};
const watch = snapshotWatch(
  { mode: "file", query: "", url: "" },
  [{ p }],
  [],
  now,
);
const row = { p, stock: true, rank: 2, gain: 10, reason: "Tăng theo tuần" };
const sale = order.parse({
  ref: "A",
  date: today(now),
  item: "DEN · Đèn",
  status: "Hoàn tất",
  amount: 120000,
  commission: 9600,
  kind: "Affiliate",
  customerId: "",
  cost: 0,
});
test("Chỉ chọn hàng trong kho có xu hướng tuần, khớp mã, hoa hồng dương", () => {
  const d = seed();
  const manual = {
    ...p,
    affiliate: { ...p.affiliate!, url: "https://vn.shp.ee/test" },
  };
  const blocked = {
    ...p,
    affiliate: { ...p.affiliate!, url: "https://shopee.vn/product/1/4" },
  };
  d.products = [p, manual, blocked];
  const summary = daySummary(
    d,
    [
      { ...row, p: manual },
      { ...row, p: blocked },
      { ...row, stock: false },
      { ...row, rank: 1 },
      { ...row, p: { ...p, affiliate: { ...p.affiliate!, rate: 0 } } },
      row,
    ],
    now,
    watch,
  );
  expect(summary.manual).toBe(1);
  expect(summary.blocked).toBe(1);
  expect(summary.candidate).toBe(row);
});
test("Không ưu tiên hàng đang bị cảnh báo tạm dừng do hủy, hoàn", () => {
  const d = seed();
  d.products = [p];
  d.orders = [
    sale,
    { ...sale, ref: "B", status: "Đã hủy" },
    { ...sale, ref: "C", status: "Hoàn trả" },
  ];
  expect(daySummary(d, [row], now, watch).candidate).toBeUndefined();
});
test("Chỉ nhắc khoản chưa nhận và chờ duyệt, loại đơn đã nhận, hủy, bán trực tiếp", () => {
  const d = seed();
  d.orders = [
    sale,
    { ...sale, ref: "B", paid: true },
    { ...sale, ref: "C", status: "Chờ xác nhận" },
    { ...sale, ref: "D", status: "Đã hủy" },
    { ...sale, ref: "E", kind: "Bán trực tiếp", commission: 0 },
  ];
  expect(daySummary(d, [], now).funds.map((g) => [g.key, g.total])).toEqual([
    ["unpaid", 9600],
    ["pending", 9600],
  ]);
});
test("Đến hạn trước lịch sắp tới trong ngày, loại lịch đã chạy và ngày mai", () => {
  const d = seed();
  const draft = {
    ...compose(d.products[0], "Bài Facebook", "", ""),
    approved: true,
  };
  d.drafts = [draft];
  d.posts = [60000, -60000, 86400000, -120000].map((offset, i) => ({
    ...plan(d, draft, ["Facebook"], now + offset)[0],
    approved: true,
    completed: i === 3 ? now : undefined,
  }));
  expect(daySummary(d, [], now).schedule.map((r) => r.status)).toEqual([
    "Đến hạn",
    "Đã lên lịch",
  ]);
});
