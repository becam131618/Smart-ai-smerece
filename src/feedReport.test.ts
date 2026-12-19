import { test, expect } from "vitest";
import { feedReport, selectOffers, type Scans } from "./feedReport";
import { shortlist, parseRequest, type Offer } from "./discovery";
const at = Date.parse("2026-04-30T03:00:00Z");
function offer(id: number, rate?: number, end = "2026-04-29"): Offer {
  return {
    p: {
      name: "Đèn " + id,
      code: "SKU" + id,
      category: "Gia dụng",
      price: 120000,
      url: "https://shopee.vn/product/10/" + id,
      feedCommission: rate,
      weeklySales: { end, previous: 10, current: 25 },
    },
  };
}
const items = [
  offer(1, 10),
  offer(2, 0),
  offer(3),
  offer(4, 5, "2025-04-29"),
  offer(5, 7),
];
const scans: Scans = [
  {
    market: "Shopee",
    source: "file",
    items: items.map((o) => ({
      ...o,
      source: "file",
      sourceId: "file-Shopee",
    })),
    live: false,
    savedAt: at,
    warnings: [],
  },
  {
    market: "Lazada",
    source: "Lazada",
    items: null,
    live: true,
    savedAt: at,
    warnings: ["Lỗi"],
  },
];
test("Tách hàng ngoài kho, hoa hồng dương và tín hiệu trong kỳ", () => {
  const rows = shortlist(items, [items[4].p], parseRequest(""), at);
  const [good, failed] = feedReport(scans, rows);
  expect(good).toMatchObject({ available: 5, found: 4, rates: 2, rising: 1 });
  expect(failed).toMatchObject({ available: null, found: 0 });
  expect(selectOffers(rows, undefined, "rising").map((r) => r.p.code)).toEqual([
    "SKU1",
  ]);
  expect(selectOffers(rows, "Lazada", "all")).toEqual([]);
});
test("Phân biệt danh mục rỗng, không khớp yêu cầu và lỗi nguồn", () => {
  const rows = shortlist(items, [], parseRequest("dưới 50k"), at);
  const report = feedReport(
    [...scans, { ...scans[0], market: "Droppii", items: [] }],
    rows,
  );
  expect(report.map((s) => s.available)).toEqual([5, null, 0]);
  expect(report.every((s) => s.found === 0)).toBe(true);
});
