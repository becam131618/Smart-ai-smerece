import { expect, test } from "vitest";
import { cardPrice, cardSales } from "./shopeePage";
import {
  analyzeShopee,
  estimate,
  evidence,
  prioritizeShopee,
  shopeeBrief,
} from "./shopeeAnalysis";
import { parseRequest, shortlist } from "./discovery";
import { readShopeeFile } from "./shopee";
import { schema } from "./model";
import { seed } from "./seed";

const at = Date.parse("2026-06-21T12:00:00+07:00");
const header =
  "Shop ID,Item ID,Product Name,Product Link,Image URL,Price,Sales,Rating Star,Commission Rate,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày";
const row = (id: number, rating: string, rate: string, counts: string) =>
  [
    99,
    id,
    "Tai nghe",
    "https://shopee.vn/product/99/" + id,
    "https://down-vn.img.susercontent.com/file/x",
    150000,
    2000,
    rating,
    rate,
    counts,
  ].join(",");
const valid = "20,50,2026-06-20";
const read = (...lines: string[]) =>
  readShopeeFile([header, ...lines].join("\n"), at)!;
const items = shortlist(
  read(
    row(1, "4.2", "35%", "10,200,2026-06-20"),
    row(2, "4.5", "12%", valid),
    row(3, "4.9", "", valid),
    row(4, "5", "25%", ",,"),
    row(5, "", "15%", valid),
  ).rows,
  [],
  parseRequest("Shopee"),
  at,
);

test("Ưu tiên tăng theo tuần, đánh giá và hoa hồng. Không dùng tổng bán để suy ra xu hướng", () => {
  const ranked = prioritizeShopee(items);
  expect(ranked.map((i) => i.p.code)).toEqual([
    "SH-99-2",
    "SH-99-3",
    "SH-99-5",
    "SH-99-4",
    "SH-99-1",
  ]);
  expect(analyzeShopee(ranked[0])?.priority).toBe(3);
  expect(analyzeShopee(ranked[3])?.label).toBe("Cần kiểm chứng sức mua");
  expect(analyzeShopee(ranked[4])?.label).toBe("Kiểm tra đánh giá");
  expect(estimate(150000, 12)).toBe(18000);
  expect(estimate(150000)).toBeUndefined();
});
test("Không xếp ưu tiên khi thiếu mốc, số âm hoặc dữ liệu cũ", () => {
  const result = read(
    row(1, "5", "10%", ",8,2026-06-20"),
    row(2, "5", "12%", "12,-1,2026-06-20"),
    row(3, "5", "15%", "10,99,2026-06-10"),
  );
  expect(result.invalid).toBe(2);
  expect(
    shortlist(result.rows, [], parseRequest("có lượt bán tăng"), at),
  ).toHaveLength(0);
  expect(
    analyzeShopee(shortlist(result.rows, [], parseRequest(""), at)[0])
      ?.priority,
  ).toBe(1);
});
test("Chỉ nhận một giá nguyên rõ ràng trên thẻ", () => {
  expect(cardPrice("Tai nghe ₫ 139.000 Đã bán 20")).toBe(139000);
  expect(cardPrice("Mẫu khác 100000 đ")).toBe(100000);
  for (const text of [
    "₫150k",
    "₫123,45",
    "₫0",
    "50.000 - 80.000 ₫",
    "10₫ 15₫",
    "₫100.000–300.000",
    "100 USD",
    "₫50 nghìn",
  ])
    expect(cardPrice(text)).toBeUndefined();
  expect(cardSales("Đã bán 1.200")).toBe(1200);
  for (const text of [
    "Đã bán 1,2k",
    "Đã bán 1.2k",
    "Đã bán 2 nghìn",
    "Đã bán 10+",
    "Đã bán 12 trong tuần",
  ])
    expect(cardSales(text)).toBeUndefined();
});
test("Lưu bằng chứng theo nguồn, nhận biết hết hạn và khôi phục sao lưu cũ", () => {
  const item = prioritizeShopee(items)[0];
  const info = evidence(
    {
      ...item,
      sourceId: "Shopee Affiliate",
      shopee: { max: item.p.price, ends: at + 1000 },
    },
    at,
  );
  const data = seed();
  data.products.push({ ...item.p, shopeeInfo: info });
  const saved = schema.parse(JSON.parse(JSON.stringify(data)));
  expect(saved.products[0].shopeeInfo).toBeUndefined();
  const p = saved.products.at(-1)!;
  expect(p.shopeeInfo?.source).toBe("API Shopee");
  expect(p.affiliate).toBeUndefined();
  expect(shopeeBrief(p, at)).toContain("20 → 50");
  expect(shopeeBrief(p, at + 1000)).toContain("hết hạn");
  expect(evidence({ ...item, source: "Trang Shopee · test" }, at)?.source).toBe(
    "Trang đã lưu",
  );
});
