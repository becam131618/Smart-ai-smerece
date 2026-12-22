import { expect, test } from "vitest";
import { compose } from "./content";
import { schema } from "./model";
import { seed } from "./seed";
import { plan, simulate, state } from "./schedule";
import { reviewSchedule, scheduleIssue } from "./scheduleCheck";
import type { PublicBatch } from "./publicMarket";
const now = Date.parse("2026-06-30T04:00:00Z");
const p = {
  code: "A",
  name: "Đèn",
  category: "Nhà",
  price: 100000,
  url: "https://www.lazada.vn/products/den-i456-s700.html",
};
const batch: PublicBatch = {
  market: "Lazada",
  rows: [{ p }],
  unavailable: [],
  source: "Test",
  invalid: 0,
  diagnostic: "",
};
function setup() {
  const data = seed();
  data.products.push(p);
  const d = { ...compose(p, "Bài Facebook", "", ""), approved: true };
  data.drafts = [d];
  data.posts = plan(data, d, ["Facebook", "Zalo", "TikTok"], now).map(
    (post, i) => ({ ...post, approved: true, at: now + i * 60000 }),
  );
  data.posts[2].completed = now;
  data.posts[2].mode = "Thủ công";
  return data;
}
test("Chỉ hủy duyệt lịch chưa chạy và giữ chặn sau sao lưu, không tự duyệt lại", () => {
  const data = setup();
  const patch = reviewSchedule(
    data,
    p,
    { ...batch, rows: [], unavailable: ["LZ-456-700"] },
    now,
    true,
  );
  expect(patch.posts.map((x) => x.approved)).toEqual([false, false, true]);
  expect(patch.posts[2]).toBe(data.posts[2]);
  const next = schema.parse(JSON.parse(JSON.stringify({ ...data, ...patch })));
  expect(state(next, next.posts[0], now)).toBe("Cần kiểm tra nguồn");
  next.posts[0].approved = true;
  for (const mode of ["Thủ công", "Tự động"] as const)
    expect(simulate(next, now, mode)[0].completed).toBeUndefined();
  const result = reviewSchedule(
    next,
    next.products.at(-1)!,
    batch,
    now + 1,
    false,
  );
  expect(result.scheduleChecks).toHaveLength(1);
  expect(state({ ...next, ...result }, result.posts[1], now)).toBe("Chờ duyệt");
});
test("So giờ từng lịch và kiểm tra lại khi chạy trễ", () => {
  const data = setup();
  const patch = reviewSchedule(
    data,
    p,
    {
      ...batch,
      rows: [{ p, publicTerms: { inStock: true, validUntil: now + 60000 } }],
    },
    now,
    false,
  );
  expect(patch.posts.map((x) => x.approved)).toEqual([true, false, true]);
  const next = { ...data, ...patch };
  expect(state(next, next.posts[0], now)).toBe("Đến hạn");
  expect(simulate(next, now + 60000, "Tự động")[0].completed).toBeUndefined();
  expect(scheduleIssue(next, next.posts[2], now + 60000)).toBe("");
});
test("Không ghi nhầm sản phẩm, giữ kho và đọc sao lưu cũ", () => {
  const data = setup();
  expect(
    schema.parse({ ...data, scheduleChecks: undefined }).scheduleChecks,
  ).toEqual([]);
  expect(() => reviewSchedule(data, { ...p }, batch, now, false)).toThrow();
  expect(() =>
    reviewSchedule(data, p, { ...batch, market: "Shopee" }, now, false),
  ).toThrow();
  const patch = reviewSchedule(
    data,
    p,
    { ...batch, rows: [{ p: { ...p, price: 125000 } }] },
    now,
    false,
  );
  expect(scheduleIssue({ ...data, ...patch }, data.posts[0], now)).toContain(
    "khác giá kho",
  );
  expect(data.products.at(-1)?.price).toBe(100000);
  expect(data.posts[0].approved).toBe(true);
});
