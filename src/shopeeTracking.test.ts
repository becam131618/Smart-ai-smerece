import { test, expect, vi } from "vitest";
import { captureCounters } from "./shopeeTracking";
import { shortlist, parseRequest, type Offer } from "./discovery";
import { discover, uniqueShopee } from "./discoverySources";
import { evidence } from "./shopeeAnalysis";
import { schema } from "./model";
import { seed } from "./seed";
const now = Date.parse("2026-04-30T11:00:00+07:00"),
  day = 86400000;
function item(sold: number, sourceId = "Shopee Affiliate", shop = 12): Offer {
  return {
    sourceId,
    shopee: { max: 100000 },
    sold,
    p: {
      code: "SH-" + shop + "-34",
      price: 100000,
      name: "Đèn",
      category: "Gia dụng",
      url: "https://shopee.vn/product/" + shop + "/34",
    },
  };
}
function series(source?: string, hours = 0) {
  const a = captureCounters({}, [item(100, source)], now - 15 * day, 1);
  const b = captureCounters(
    a.days,
    [item(120, source)],
    now - 8 * day + hours * 3600000,
    1,
  );
  return captureCounters(b.days, [item(170, source)], now - day, 1);
}
test("Ba mốc cùng nguồn theo ngày Việt Nam, không dùng hôm nay làm tuần đã kết thúc", () => {
  const c = series();
  expect(c.updates.size).toBe(0);
  const row = item(171);
  const d = captureCounters(c.days, [row], now);
  expect(d.updates.get(row)).toEqual({
    previous: 20,
    current: 50,
    end: "2026-04-29",
  });
  expect(captureCounters(d.days, [item(172)], now + 1).updates.size).toBe(1);
  expect(captureCounters(c.days, [item(20)], now).resets).toBe(1);
  expect(
    captureCounters(series(undefined, 4).days, [row], now).updates.size,
  ).toBe(0);
});
test("Không trộn shop, URL thay thế, tệp cũ hoặc dữ liệu API", () => {
  const url = "https://example.org/source";
  const { days } = series(url);
  for (const row of [item(171), item(171, url, 33), item(171, "file-Shopee")])
    expect(captureCounters(days, [row], now, 1).updates.size).toBe(0);
  expect(captureCounters(days, [item(171, url)], now, 2).updates.size).toBe(0);
  expect(captureCounters(days, [item(171, url)], now, 1).updates.size).toBe(1);
  expect(captureCounters({}, [item(171, "file-Shopee")], now, 1).count).toBe(0);
  const row = item(171, url);
  expect(
    schema.parse({
      ...seed(),
      products: [{ ...row.p, shopeeInfo: evidence(row, now) }],
    }).products[0].shopeeInfo?.source,
  ).toBe("URL Shopee");
});
test("Tìm riêng chỉ dùng nguồn Shopee và chặn yêu cầu sai sàn", async () => {
  const spy = vi
    .spyOn(globalThis, "fetch")
    .mockRejectedValue(Error("Không gọi mạng"));
  try {
    const search = (text: string) =>
      discover(
        parseRequest(text),
        ["https://example.org/other"],
        new AbortController().signal,
        false,
        undefined,
        undefined,
        [
          {
            market: "Lazada",
            at: now,
            count: 1,
            url: "https://example.org/laz",
          },
        ],
        true,
      );
    const result = await search("");
    expect(result.q.market).toBe("shopee");
    expect(result.loadedProducts).toBe(false);
    expect(result.issues.join(" ")).toContain("Chưa có nguồn Shopee");
    await expect(search("Đèn Lazada")).rejects.toThrow("sàn khác");
    expect(spy).not.toHaveBeenCalled();
  } finally {
    spy.mockRestore();
  }
});

test("Giá cũ không xuất hiện lại khi giá API vượt ngân sách", () => {
  const live = item(500);
  const old = item(300, "file-Shopee");
  old.p.price = 50000;
  old.p.url = "https://shopee.vn/den-i.12.34";
  const offers = uniqueShopee([old, live, item(200, "file-Shopee", 39)]);
  expect(offers).toHaveLength(2);
  expect(offers[0]).toBe(live);
  expect(
    shortlist(offers, [], parseRequest("Shopee dưới 90k"), now),
  ).toHaveLength(0);
});

test("Tìm tăng trưởng gọi API đã nối, không lấy lượt đọc thay lượt bán", async () => {
  const api = await import("./shopee");
  const request = vi
    .spyOn(api, "loadShopee")
    .mockResolvedValue({ rows: [item(240)], invalid: 0 });
  const network = vi.spyOn(globalThis, "fetch").mockRejectedValue(Error());
  const tracking = await import("./shopeeTracking");
  const capture = vi
    .spyOn(tracking, "trackLive")
    .mockResolvedValue({ count: 1, matched: 0, resets: 0 });
  try {
    const q = parseRequest("Đèn có lượt bán tăng");
    const signal = new AbortController().signal;
    const access = { token: "" };
    const report = await discover(q, [], signal, false, access);
    expect(request).toHaveBeenCalledWith(q.term, access, signal);
    expect(capture).toHaveBeenCalledTimes(1);
    expect(report.tracking?.count).toBe(1);
    expect(shortlist(report.offers, [], q)).toEqual([]);
    await discover(
      parseRequest("Lazada có lượt bán tăng"),
      [],
      signal,
      false,
      access,
    );
    expect(request).toHaveBeenCalledTimes(1);
    expect(network).not.toHaveBeenCalled();
  } finally {
    vi.restoreAllMocks();
  }
});
test("Bộ đếm giảm rồi tăng lại trong ngày vẫn chặn ước tính tuần", () => {
  const low = captureCounters(series().days, [item(12)], now);
  const recovered = captureCounters(low.days, [item(200)], now + 60000);
  expect(recovered.resets).toBe(1);
  expect(recovered.updates.size).toBe(0);
});
