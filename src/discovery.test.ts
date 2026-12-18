import { expect, test } from "vitest";
import { parseRequest, interest, shortlist } from "./discovery";
import { parseTiki } from "./discoverySources";
import type { Product } from "./model";

test("Để trống dò nhiều nhóm, tìm cụ thể giữ từ khóa, ngưỡng và sàn", () => {
  const titles = parseRequest("").titles;
  expect(titles).toContain("Quạt điện");
  expect(titles).toContain("Tai nghe");
  expect(parseRequest("Tìm đồ gia dụng").titles).not.toContain("Tai nghe");
  expect(
    parseRequest("Tìm cho tôi tai nghe trên Shopee dưới 500k, hoa hồng từ 10%"),
  ).toMatchObject({
    term: "tai nghe",
    max: 499999,
    market: "shopee",
    minimum: 10,
    strict: false,
  });
  expect(
    parseRequest("Loa tại TikTok Shop giá tối đa 1,5 triệu hoa hồng trên 8,5%"),
  ).toMatchObject({
    term: "Loa",
    max: 1500000,
    market: "tiktok shop",
    minimum: 8.5,
    strict: true,
  });
  expect(parseRequest("Quạt dưới 300.000, hoa hồng từ 12%").max).toBe(299999);
  expect(() => parseRequest("Tai nghe hoa hồng từ 101%")).toThrow();
  expect(() => parseRequest("https://example.org/?key=test")).toThrow();
});
const time = Date.parse("2026-06-21T22:45Z");
function views(start = 1) {
  return Object.fromEntries(
    Array.from({ length: 14 }, (_, i) => [
      new Date(time - (i + start) * 86400000).toISOString().slice(0, 10),
      i < 7 ? 15 : 10,
    ]),
  );
}
test("So hai tuần đủ ngày, chấp nhận nguồn chậm hai ngày", () => {
  expect(interest("A", { ...views(), "2026-06-21": 9999 }, time)).toEqual({
    title: "A",
    now: 105,
    before: 70,
    growth: 50,
    end: "2026-06-20",
  });
  expect(interest("A", views(3), time)?.end).toBe("2026-06-18");
});
test("Bỏ kỳ thiếu, cũ, quá nhỏ hoặc giảm", () => {
  for (const rows of [
    views(4),
    { ...views(), "2026-06-16": null },
    { ...views(), "2026-06-10": 1000 },
    Object.fromEntries(Object.keys(views()).map((k, i) => [k, i < 7 ? 8 : 1])),
  ])
    expect(interest("A", rows, time)).toBeUndefined();
});
const p: Product = {
  code: "A",
  name: "Tai nghe",
  price: 250000,
  category: "Công nghệ",
  url: "https://shopee.vn/product/123/456",
  origin: "Danh mục",
  feedCommission: 10,
};
test("Loại mẫu, thiếu dữ liệu bắt buộc, sai sàn và trùng kho", () => {
  const q = parseRequest("Tai nghe Shopee dưới 500k hoa hồng từ 10%");
  const batch: Product[] = [
    { ...p, origin: "Mẫu" },
    { ...p, feedCommission: undefined },
    { ...p, price: 500000 },
    { ...p, url: "https://shopee.vn.example.org/abc" },
    { ...p, url: "" },
    p,
    p,
  ];
  const offers = batch.map((p) => ({ p }));
  expect(shortlist(offers, [], q).map((o) => o.p)).toEqual([p]);
  expect(
    shortlist(
      offers,
      [{ ...p, code: "B", url: "https://shopee.vn/Test-i.123.456?a=3" }],
      q,
    ),
  ).toHaveLength(0);
  expect(shortlist(offers, [], parseRequest("hoa hồng trên 10%"))).toHaveLength(
    0,
  );
});
test("Tăng lượt tìm có mốc được ưu tiên, không suy tăng trưởng từ số bán", () => {
  const research = {
    supplier: "A",
    before: 80,
    now: 100,
    competition: 30,
    trust: 80,
    creative: 60,
    commission: 10,
    sample: false,
  };
  const rows = shortlist(
    [
      { p, sold: 1000 },
      { p: { ...p, code: "B", url: "https://example.org/item", research } },
    ],
    [],
    parseRequest(""),
  );
  expect(rows.map((r) => r.rising)).toEqual([true, false]);
  expect(rows[0].score?.trend).toBe("+25%");
  expect(rows[1].score).toBeUndefined();
});
test("Tiki chỉ nhận ảnh nguồn và đúng mã sản phẩm, giữ mã nhà bán", () => {
  const row = {
    id: 15,
    name: "Quạt thử",
    price: 180000,
    url_path: "quat-p15.html?spid=17&track=1",
    thumbnail_url: "https://salt.tikicdn.com/a.png",
    quantity_sold: { value: 30 },
  };
  const results = parseTiki({
    data: [
      row,
      { ...row, thumbnail_url: "https://tikicdn.com.example.org/f.jpg" },
      { ...row, id: 16 },
      { ...row, url_path: "https://example.org/quat-p15.html" },
    ],
  });
  expect(results).toHaveLength(1);
  expect(results[0]).toMatchObject({
    sold: 30,
    p: {
      code: "TK-15",
      url: "https://tiki.vn/quat-p15.html?spid=17",
      photo: row.thumbnail_url,
    },
  });
  expect(results[0].p.affiliate).toBeUndefined();
});
