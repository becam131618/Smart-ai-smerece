import { observe } from "./observations";
import { expect, test } from "vitest";
import { salesSignal, salesText, vietnamDay } from "./marketEvidence";
import { parseRequest, shortlist } from "./discovery";
import { discover } from "./discoverySources";
import { parseCatalog } from "./catalog";
import { seed } from "./seed";
import { schema } from "./model";
const at = Date.parse("2026-05-12T17:30:00Z");
const valid = { previous: 50, current: 55, end: "2026-05-12" };
const csv =
  "Mã sản phẩm,Tên sản phẩm,Giá bán,Nhà bán,Link sản phẩm,Hoa hồng,Đã bán 7 ngày trước,Đã bán 7 ngày,Đến ngày\nA,Tai nghe,250000,Cửa hàng A,https://shopee.vn/product/10/20,10%,50,55,2026-05-12";
const [p] = parseCatalog(csv).items;
test("Giữ nhà bán, số theo tuần và khôi phục cả dữ liệu cũ", () => {
  expect(p).toMatchObject({ seller: "Cửa hàng A", weeklySales: valid });
  const data = seed();
  data.products.push(p);
  const saved = schema.parse(JSON.parse(JSON.stringify(data)));
  expect(saved.products.at(-1)).toMatchObject({ weeklySales: valid });
  expect(saved.products[0].weeklySales).toBeUndefined();
});
test("Bỏ hàng thiếu kỳ, số âm hoặc ngày không hợp lệ", () => {
  for (const value of [
    ",55,2026-05-12",
    "50,-1,2026-05-12",
    "50,55,2026-02-29",
  ])
    expect(() =>
      parseCatalog(csv.replace("50,55,2026-05-12", value)),
    ).toThrow();
});
test("Theo giờ Việt Nam, chỉ so hai tuần đã kết thúc gần đây, đủ quy mô", () => {
  expect(vietnamDay(at)).toBe("2026-05-13");
  expect(salesSignal(valid, at)?.qualified).toBe(true);
  expect(salesSignal({ ...valid, end: "2026-05-06" }, at)?.qualified).toBe(
    true,
  );
  for (const patch of [
    { end: "2026-05-13" },
    { end: "2026-05-05" },
    { previous: 9 },
    { previous: 100, current: 109 },
    { previous: 10, current: 14 },
    { current: 40 },
  ]) {
    expect(salesSignal({ ...valid, ...patch }, at)?.qualified).toBe(false);
  }
  expect(salesText(salesSignal({ ...valid, previous: 0 }, at))).not.toContain(
    "%",
  );
});
test("Lọc tăng trưởng theo câu tiếng Việt, không dựa vào số bán tích lũy", () => {
  const q = parseRequest("Tìm tai nghe Shopee có lượt bán tăng dưới 500k");
  expect(q).toMatchObject({
    term: "tai nghe",
    salesOnly: true,
    market: "shopee",
    max: 499999,
  });
  const other = {
    ...p,
    url: "https://shopee.vn/product/11/22",
    weeklySales: undefined,
  };
  const rows = shortlist([{ p }, { p: other, sold: 900 }], [], q, at);
  expect(rows).toHaveLength(1);
  expect(rows[0].p).toBe(p);
});
test("Hai cửa hàng cùng mã, bỏ trùng URL, không ghép nhầm biến thể Tiki", () => {
  const a = { ...p, url: "https://tiki.vn/tai-nghe-p99.html?spid=1" };
  const b = {
    ...a,
    seller: "Nhà bán B",
    url: a.url.replace("=1", "=2"),
    weeklySales: { ...valid, current: 100 },
  };
  const rows = shortlist(
    [{ p: a }, { p: b }, { p: a }],
    [],
    parseRequest(""),
    at,
  );
  expect(rows.map((r) => r.p.code)).toEqual(["A-2", "A"]);
  expect(rows[0].p.supplierCode).toBe("A");
  expect(
    shortlist([{ p: a }, { p: b }], [a], parseRequest(""), at).map(
      (r) => r.p.url,
    ),
  ).toEqual([b.url]);
});
test("Một tệp lỗi vẫn phân tích các nguồn khác và loại dữ liệu mẫu", async () => {
  const result = await discover(
    parseRequest(""),
    [
      new File(["hỏng"], "bad.csv"),
      new File([csv], "abc.csv"),
      new File([JSON.stringify([{ ...p, origin: "Mẫu" }])], "demo.json"),
    ],
    new AbortController().signal,
    true,
  );
  expect(result.offers).toHaveLength(1);
  expect(result.issues).toHaveLength(2);
  expect(result.offers[0].source).toContain("abc.csv");
});
test("Mốc độc lập theo nguồn và nhà bán, không đổi kho khi giá hoặc tỷ lệ đổi", () => {
  const first = observe([{ p, sourceId: "A", sold: 100 }], at, []);
  const next = {
    p: { ...p, price: 230000, feedCommission: 12 },
    sourceId: "A",
    sold: 110,
  };
  const skipped = observe([], at + 1000, first.history);
  const result = observe([next], at + 2000, skipped.history);
  expect(result.changes.get(next)).toContain(
    "Giá 250.000 → 230.000 ₫ · Hoa hồng 10% → 12% · Số đã bán 100 → 110",
  );
  expect(p.price).toBe(250000);
  expect(
    observe([{ ...next, sourceId: "B" }], at + 1000, first.history).changes
      .size,
  ).toBe(0);
  expect(
    observe(
      [{ ...next, p: { ...next.p, seller: "B" } }],
      at + 1000,
      first.history,
    ).changes.size,
  ).toBe(0);
  expect(observe([next], at + 31 * 86400000, first.history).changes.size).toBe(
    0,
  );
});
