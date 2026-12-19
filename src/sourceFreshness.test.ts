import { expect, test } from "vitest";
import {
  checkPeriods,
  checkStockEvidence,
  sourceHealth,
} from "./sourceFreshness";
import { snapshotWatch, combineMarkets } from "./watch";
import { vietnamDay } from "./marketEvidence";
import type { Product } from "./model";
import type { Scans } from "./feedReport";

const now = Date.parse("2026-06-15T17:00:00Z");
const url = "https://example.org/list";
const p: Product = {
  code: "A",
  name: "Đèn",
  price: 50000,
  category: "Đèn",
  url: "https://shopee.vn/product/12/34",
  affiliate: {
    network: "Shopee",
    url: "https://shopee.vn/den-i.12.34?ref=test",
    rate: 5,
  },
};
function offer(age: number) {
  return {
    p: {
      ...p,
      feedCommission: 5,
      weeklySales: {
        end: vietnamDay(now - age * 86400000),
        previous: 20,
        current: 45,
      },
    },
    sourceId: url,
    source: "Shopee",
  };
}
const valid = offer(1);
const config = { mode: "feeds" as const, url: "", query: "" };
const watch = snapshotWatch(config, [valid], [], now);
test("Kỳ hợp lệ từ hôm qua đến 7 ngày trước, loại ngày hiện tại theo giờ Việt Nam", () => {
  expect(
    checkPeriods(
      [
        offer(0),
        offer(-1),
        offer(1),
        offer(7),
        offer(8),
        { p },
        { ...valid, shopee: { max: 50000, ends: now } },
      ],
      now,
    ),
  ).toEqual({
    fresh: 2,
    old: 1,
    unfinished: 2,
    missing: 1,
    expired: 1,
    total: 7,
  });
});
test("Quét lại không thay đổi ngày chốt kỳ, loại mốc trước nửa đêm và lỗi toàn nguồn", () => {
  const stale = snapshotWatch(config, [offer(8)], [], now);
  expect(sourceHealth(stale, now)[0].label).toContain("đã cũ");
  expect(checkStockEvidence(watch, now)(valid.p)).toBe("");
  for (const w of [
    undefined,
    stale,
    { ...watch, at: now - 1 },
    { ...watch, at: now + 16000 },
    { ...watch, failedAt: now },
    { ...watch, offers: [] },
  ]) {
    expect(checkStockEvidence(w, now)(valid.p)).toBeTruthy();
  }
});
test("Giá, tỷ lệ hoa hồng, số bán và mã hàng phải đúng nguồn", () => {
  const reason = checkStockEvidence(watch, now);
  for (const patch of [
    { price: 52000 },
    { affiliate: { ...p.affiliate!, rate: 6 } },
    { weeklySales: { ...valid.p.weeklySales, current: 50 } },
    { url: "https://shopee.vn/product/12/35" },
  ])
    expect(reason({ ...valid.p, ...patch })).toBeTruthy();
  expect(reason({ ...valid.p, url: "https://shopee.vn/den-i.12.34" })).toBe("");
});
test("Sàn hỏng chỉ giữ mốc lịch sử và không làm mất cơ hội của sàn khác", () => {
  const scans: Scans = [
    {
      market: "Shopee",
      source: "Shopee",
      live: true,
      savedAt: now,
      items: [valid],
      warnings: [],
    },
    {
      market: "Lazada",
      source: "Lazada",
      live: true,
      savedAt: now,
      items: null,
      warnings: ["Lỗi"],
    },
  ];
  const w = combineMarkets(
    config,
    scans,
    new Map([
      ["Shopee", url],
      ["Lazada", url + "2"],
    ]),
    now,
  );
  expect(sourceHealth(w, now).map((r) => r.attention)).toEqual([false, true]);
  expect(checkStockEvidence(w, now)(valid.p)).toBe("");
  w.sources!.Shopee!.failed = true;
  expect(checkStockEvidence(w, now)(valid.p)).toBeTruthy();
});
test("Giữ mốc từ kiểm tra một nguồn chỉ khi URL không đổi", () => {
  const prior = {
    ...watch,
    feedKey: JSON.stringify([["Shopee", url]]),
    offers: [{ ...valid, sourceId: undefined }],
  };
  const scans: Scans = [
    {
      market: "Shopee",
      source: "Shopee",
      live: true,
      savedAt: now,
      items: [valid],
      warnings: [],
    },
  ];
  const previous = (address: string) =>
    combineMarkets(
      config,
      scans,
      new Map([["Shopee", address]]),
      now + 1000,
      prior,
    ).sources?.Shopee?.snapshot?.previous;
  expect(previous(url)).toBe(now);
  expect(previous(url + "2")).toBeUndefined();
});
