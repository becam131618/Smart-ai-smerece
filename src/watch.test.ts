import { expect, test } from "vitest";
import {
  combineMarkets,
  dailyPicks,
  snapshotWatch,
  scanWatch,
  type WatchConfig,
} from "./watch";
import { seed } from "./seed";
import type { Offer } from "./discovery";

const config: WatchConfig = {
  mode: "file",
  url: "",
  query: "tai nghe dưới 200k",
};
const at = Date.parse("2026-08-21T16:00:00Z");
function item(n: number, price = 140000): Offer {
  return {
    p: {
      ...seed().products[0],
      origin: "Danh mục",
      code: "ID" + n,
      url: "https://shopee.vn/product/12/" + n,
      price,
      feedCommission: 10,
    },
    sold: 35,
  };
}
const old = snapshotWatch(config, [item(1), item(2, 240000)], [], at);
test("Mốc đầu loại trùng và không tự gắn nhãn mới", () => {
  expect(old.added).toEqual([]);
  expect(snapshotWatch(config, [item(1), item(1)], [], at).offers).toHaveLength(
    1,
  );
  expect(() =>
    snapshotWatch(config, [{ p: seed().products[0] }], [], at),
  ).toThrow();
});
test("Mặt hàng giảm giá xuống dưới ngưỡng là biến động, không phải hàng mới", () => {
  const updated = snapshotWatch(config, [item(2), item(3)], [], at + 100, old);
  const picks = dailyPicks(updated, [], at);
  expect(picks.newRows[0].p.code).toBe("ID3");
  expect(picks.updates[0].change).toContain("240.000 → 140.000");
  expect(dailyPicks(updated, [item(3).p], at).newRows).toEqual([]);
});
test("Theo ngày Việt Nam, lọc ưu đãi hết hạn và không nhầm khi đổi nguồn", () => {
  const next = snapshotWatch(
    { ...config, mode: "url", url: "https://example.org" },
    [{ ...item(1), shopee: { max: 140000, ends: at + 3000 } }],
    [],
    at,
    old,
  );
  expect(next.previous).toBeUndefined();
  expect(dailyPicks(next, [], at + 3600000)).toMatchObject({
    today: false,
    rows: [],
  });
});
test("Không tải URL có mật khẩu và không gửi bộ lọc hoa hồng tới Tiki", async () => {
  const signal = new AbortController().signal;
  await expect(
    scanWatch(
      { ...config, mode: "url", url: "https://u:p@example.org" },
      signal,
    ),
  ).rejects.toThrow(/HTTPS/);
  await expect(
    scanWatch({ ...config, mode: "tiki", query: "hoa hồng từ 3%" }, signal),
  ).rejects.toThrow(/Tiki/);
});
const day = 86400000;
const source: WatchConfig = {
  ...config,
  mode: "url",
  url: "https://example.org/products.csv",
};
const point = (i: number, sold: number, prev?: typeof old, cfg = source) =>
  snapshotWatch(cfg, [{ ...item(1), sold }], [], at + i * day, prev);
test("Ba ngày tăng tốc, quét lại cùng ngày chỉ thay mốc gần nhất", () => {
  const one = point(0, 100);
  const two = point(1, 110, point(1, 108, one));
  const three = point(2, 130, two);
  expect(dailyPicks(two, [], two.at).radar.early).toBe(0);
  const result = dailyPicks(three, [], three.at).radar;
  expect(result.early).toBe(1);
  expect(result.ranked[0].reason).toContain("10 → 20");
  expect(result.weekly).toBe(0);
  expect(dailyPicks(three, [item(1).p], three.at).radar.ranked).toEqual([]);
});
test("Không ghép mốc lệch giờ, đổi nguồn, mất ngày, tệp rời hoặc bộ đếm giảm", () => {
  const two = point(1, 110, point(0, 100));
  for (const w of [
    point(2, 122, two),
    point(3, 175, two),
    point(2.3, 150, two),
    point(2, 150, two, { ...source, url: "https://other.org" }),
    point(2, 150, point(1, 3, two)),
    point(
      2,
      150,
      point(1, 110, point(0, 100, undefined, config), config),
      config,
    ),
    point(2, 150, { ...two, tracks: undefined }),
  ])
    expect(dailyPicks(w, [], w.at).radar.ranked).toEqual([]);
});
test("Tách kỳ cũ, bỏ điểm thấp và tuần giảm, ưu tiên tăng tuần trước tín hiệu sớm", () => {
  const prev = point(1, 110, point(0, 100));
  const products = [
    { ...item(1), sold: 160 },
    ...[20, 50, 10, 50].map((current, i) => {
      const o = item(i + 2);
      return {
        ...o,
        rating: i === 1 ? 4 : 5,
        p: {
          ...o.p,
          weeklySales: {
            end: i === 3 ? "2026-07-01" : "2026-08-22",
            previous: 15,
            current,
          },
        },
      };
    }),
  ];
  const w = snapshotWatch(source, products, [], at + 2 * day, prev);
  const r = dailyPicks(w, [], w.at).radar;
  expect(r).toMatchObject({
    fresh: 3,
    stale: 1,
    excluded: 2,
    weekly: 1,
    early: 1,
  });
  expect(r.ranked.map((x) => x.item.p.code)).toEqual(["ID2", "ID1"]);
});
test("Đọc mốc cũ theo URL, chỉ đặt lại sàn thay nguồn", () => {
  const cfg: WatchConfig = { mode: "feeds", query: "", url: "" };
  const url = "https://example.org/a";
  const legacy = snapshotWatch(cfg, [{ ...item(1), sourceId: url }], [], at);
  const updated = { ...item(1, 120000), source: "Shopee", sourceId: url };
  const scan = {
    market: "Shopee" as const,
    items: [updated],
    savedAt: at,
    live: true,
    source: "Shopee",
    warnings: [],
  };
  const next = combineMarkets(
    cfg,
    [scan],
    new Map([["Shopee", url]]),
    at + day,
    legacy,
  );
  expect(next.changed).toHaveLength(1);
  expect(next.sources?.Shopee?.snapshot?.previous).toBe(at);
  const replaced = combineMarkets(
    cfg,
    [{ ...scan, items: [{ ...updated, sourceId: url + "2" }] }],
    new Map([["Shopee", url + "2"]]),
    at + 2 * day,
    next,
  );
  expect(replaced.sources?.Shopee?.snapshot?.previous).toBeUndefined();
});
test("Chỉ gợi ý tăng trưởng tuần có hoa hồng, loại hàng trong kho và điểm thấp", () => {
  const offers = [10, 0, 12, 5].map((feedCommission, i) => ({
    ...item(i + 1),
    rating: i === 2 ? 4 : 5,
    p: {
      ...item(i + 1).p,
      feedCommission,
      weeklySales: { end: "2026-08-20", previous: 12, current: 25 },
    },
  }));
  const w = snapshotWatch(source, offers, [], at);
  expect(dailyPicks(w, [offers[3].p], at).rising.map((o) => o.p.code)).toEqual([
    "ID1",
  ]);
  expect(dailyPicks(w, [], at + 8 * day).rising).toEqual([]);
});
