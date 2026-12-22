import { test, expect } from "vitest";
import { addDay, weeklyOffers, checkpoints, shift } from "./shopeeHistory";
import { shortlist, parseRequest } from "./discovery";
import { vietnamDay } from "./marketEvidence";
import { discover } from "./discoverySources";

const at = Date.parse("2026-05-13T00:15:00+07:00");
const latest = "2026-05-12";
const [a, b, c] = checkpoints(latest);
const source = (sales?: number, patch = {}) =>
  JSON.stringify({
    nodes: [
      {
        shopId: "12",
        itemId: "34",
        productName: "Quạt thử",
        priceMin: 120000,
        sales,
        imageUrl: "https://down-vn.img.susercontent.com/file/x",
        productLink: "https://shopee.vn/product/12/34",
        commissionRate: 0.12,
        ...patch,
      },
    ],
  });
const recent = addDay(undefined, c, source(155), at);
const second = addDay(recent, b, source(120, { priceMin: 200000 }), at);
const full = addDay(second, a, source(100), at);
test("Ba mốc liên tiếp tính hai tuần, giữ đúng giá mới và lọc theo yêu cầu", () => {
  expect([a, b, c]).toEqual(["2026-04-28", "2026-05-05", "2026-05-12"]);
  expect(full.days[a]).toEqual({ "SH-12-34": 100 });
  const result = weeklyOffers(full, at);
  expect(result.rising).toBe(1);
  const rows = shortlist(
    result.offers,
    [],
    parseRequest("quạt Shopee có lượt bán tăng dưới 150k hoa hồng từ 10%"),
    at,
  );
  expect(rows[0].p).toMatchObject({
    price: 120000,
    weeklySales: { end: c, previous: 20, current: 35 },
  });
  expect(rows[0].p.affiliate).toBeUndefined();
  expect(
    shortlist(result.offers, [rows[0].p], parseRequest(""), at),
  ).toHaveLength(0);
});
test("Không suy diễn khi thiếu mốc, sai shop, tổng giảm, ngày lệch hoặc yếu", () => {
  const other = source(100, {
    shopId: "99",
    productLink: "https://shopee.vn/product/99/34",
  });
  for (const h of [
    second,
    addDay(second, a, other, at),
    addDay(second, shift(a, 1), source(100), at),
  ])
    expect(weeklyOffers(h, at)).toMatchObject({ missing: 1, rising: 0 });
  expect(weeklyOffers(addDay(full, b, source(90), at), at)).toMatchObject({
    reset: 1,
    rising: 0,
  });
  expect(weeklyOffers(addDay(full, c, source(141), at), at).rising).toBe(0);
  expect(weeklyOffers(full, at).rising).toBe(1);
});
test("Từ chối ngày sai, dữ liệu thiếu, mẫu và trùng, giữ mốc cũ", () => {
  for (const day of [
    "2026-05-13",
    "2026-05-14",
    "2026-04-21",
    "2026-04-31",
    "",
  ])
    expect(() => addDay(full, day, source(1), at)).toThrow();
  for (const text of [
    source(),
    source(-3),
    source(123, { sample: true }),
    source(100, { itemId: 2 }),
    JSON.stringify({ nodes: Array(2).fill(JSON.parse(source(5)).nodes[0]) }),
    "[]",
  ])
    expect(() => addDay(full, c, text, at)).toThrow();
  expect(full.days[c]["SH-12-34"]).toBe(155);
});
test("Đúng ngày Việt Nam và bỏ ưu đãi hết hạn khi xem lại", () => {
  expect(weeklyOffers(full, at + 6 * 86400000).rising).toBe(1);
  expect(weeklyOffers(full, at + 7 * 86400000)).toMatchObject({
    stale: true,
    offers: [],
  });
  const closed = addDay(
    full,
    c,
    source(160, { periodEndTime: at / 1000 - 60 }),
    at,
  );
  expect(weeklyOffers(closed, at)).toMatchObject({ expired: 1, offers: [] });
});
test("Chỉ dùng dữ liệu đã lưu khi đúng sàn, không gọi mạng khi xem mốc", async () => {
  const date = shift(vietnamDay(Date.now()), -1);
  const history = addDay(undefined, date, source(150));
  const saved = (term: string) =>
    discover(
      parseRequest(term),
      [],
      new AbortController().signal,
      true,
      undefined,
      history,
    );
  expect((await saved("Shopee")).offers[0].sold).toBe(150);
  expect((await saved("Lazada")).offers).toHaveLength(0);
});
test("Đối chiếu giá theo ngày dù nhập ngược, thay mốc chỉ cập nhật đúng ngày", () => {
  const initial = weeklyOffers(full, at).comparisons[0];
  expect(initial.price).toMatchObject({
    fell: true,
    values: [120000, 200000, 120000],
  });
  expect(initial.sales.delta).toBe(15);
  const steady = addDay(full, b, source(120), at);
  expect(weeklyOffers(steady, at).comparisons[0].price?.fell).toBe(false);
  expect(weeklyOffers(full, at).comparisons[0].price?.fell).toBe(true);
  expect(
    weeklyOffers(addDay(full, c, source(119), at), at).comparisons,
  ).toEqual([]);
  expect(weeklyOffers(full, at + 7 * 86400000).comparisons).toEqual([]);
});
test("Mốc cũ không có giá vẫn tính lượt bán và không suy diễn giá", () => {
  const legacy = { ...full, prices: undefined };
  const partial = addDay(legacy, b, source(120), at);
  const report = weeklyOffers(partial, at);
  expect(report.rising).toBe(1);
  expect(report.comparisons[0].price).toBeUndefined();
  expect(report.offers[0].change).toContain("Chưa đủ ba mốc giá");
});
