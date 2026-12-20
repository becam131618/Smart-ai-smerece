import { expect, test } from "vitest";
import { capturePartners, partnerSamples } from "./partnerTracking";
import { parseFeed } from "./marketFeeds";
import type { Ledger } from "./counterWeeks";

const start = Date.parse("2026-04-01T10:00:00+07:00"),
  day = 86400000;
const csv = (at: number, sold: number) =>
  "SKU,Product Name,Sale Price,Product URL,Main Image,Tổng bán tích lũy,Nguồn cập nhật lúc\nA,Đèn,120000,https://www.lazada.vn/products/den-i123-s456.html,https://example.org/p.jpg," +
  sold +
  "," +
  new Date(at).toISOString();
function sample(d: number, n: number, live = true, source = 1, sku = "A") {
  const at = start + d * day;
  return partnerSamples([
    {
      market: "Lazada",
      live,
      savedAt: source,
      source: "test",
      items: parseFeed(
        "Lazada",
        csv(at, n).replace("A,Đèn", sku + ",Đèn"),
        at,
      ).map((o) => ({ ...o, source: "test", sourceId: "test" })),
      warnings: [],
    },
  ]);
}
function add(old: Ledger, d: number, n: number) {
  return capturePartners(old, sample(d, n), start + day * d);
}
const first = add({}, 0, 100),
  second = add(first.days, 7, 120),
  third = add(second.days, 14, 160);
test("Dùng giờ nguồn, chỉ tính tuần kết thúc và không ghi lại mốc trùng", () => {
  expect(third.updates.size).toBe(0);
  const repeat = capturePartners(third.days, sample(14, 160), start + 15 * day);
  expect(repeat.added).toBe(0);
  expect([...repeat.updates.values()]).toEqual([
    { previous: 20, current: 40, end: "2026-04-15" },
  ]);
  expect(
    capturePartners(third.days, sample(14, 161), start + 15 * day).skipped,
  ).toBe(1);
  expect(
    capturePartners(third.days, sample(14, 160), start + 16 * day).skipped,
  ).toBe(1);
  expect(capturePartners({}, sample(1, 5), start).skipped).toBe(1);
});
test("Không nối nhầm nguồn, mã, tệp hoặc bộ đếm giảm rồi phục hồi", () => {
  expect(sample(15, 161, false)).toEqual([]);
  for (const samples of [
    sample(15, 161, true, 2),
    sample(15, 161, true, 1, "B"),
  ])
    expect(
      capturePartners(third.days, samples, start + 15 * day).updates.size,
    ).toBe(0);
  const reset = add(third.days, 15, 1);
  expect(reset.resets).toBe(1);
  expect(add(reset.days, 15.01, 200).updates.size).toBe(0);
});
test("Không suy diễn số bán 30 ngày và không nhận mốc thiếu giờ hoặc số âm", () => {
  const raw = csv(start, 120);
  expect(
    parseFeed("Lazada", raw.replace("Tổng bán tích lũy", "Sold 30d"), start)[0]
      .sold,
  ).toBeUndefined();
  expect(() =>
    parseFeed("Lazada", raw.replace("Nguồn cập nhật lúc", "Khác"), start),
  ).toThrow();
  expect(() => parseFeed("Lazada", csv(start, -1), start)).toThrow();
});
