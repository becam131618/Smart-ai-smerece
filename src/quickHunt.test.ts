import { test, expect } from "vitest";
import { parseRequest } from "./discovery";
import { pickTopic, planQuick, primaryRoute } from "./quickHunt";

const targetMarkets = (
  mode: Parameters<typeof planQuick>[0],
  q: ReturnType<typeof parseRequest>,
) => planQuick(mode, q, []).markets;
test("Giới hạn yêu cầu theo sàn đã chọn", () => {
  expect(targetMarkets("Cả hai", parseRequest(""))).toEqual([
    "Shopee",
    "Lazada",
  ]);
  expect(targetMarkets("Cả hai", parseRequest("Lazada tai nghe"))).toEqual([
    "Lazada",
  ]);
  expect(targetMarkets("Shopee", parseRequest("dưới 200k"))).toEqual([
    "Shopee",
  ]);
  expect(() => targetMarkets("Lazada", parseRequest("Shopee"))).toThrow();
  expect(() =>
    targetMarkets("Cả hai", parseRequest("hoa hồng từ 5%")),
  ).toThrow();
  expect(() =>
    targetMarkets("Cả hai", parseRequest("lượt bán tăng")),
  ).toThrow();
});
test("Chọn chủ đề trong danh sách đã yêu cầu, không bịa khi thiếu dữ liệu", () => {
  const q = parseRequest("");
  const signal = {
    title: "Tai nghe",
    before: 100,
    now: 150,
    growth: 50,
    end: "2026-06-01",
  };
  expect(pickTopic(q, [{ ...signal, title: "Khác" }, signal])).toBe(signal);
  expect(() => pickTopic(q, [])).toThrow();
});

test("Tìm không từ khóa và tiêu chí số liệu chỉ dùng đúng danh mục đã nối", () => {
  const feeds = (["Lazada", "Shopee", "TikTok Shop"] as const).map(
    (market) => ({ market, items: [], at: 1, count: 0 }),
  );
  expect(planQuick("Cả hai", parseRequest(""), feeds)).toEqual({
    markets: ["Shopee", "Lazada"],
    selected: feeds.slice(0, 2),
    direct: true,
  });
  expect(
    planQuick("Cả hai", parseRequest("Shopee tai nghe hoa hồng từ 5%"), feeds),
  ).toEqual({ markets: ["Shopee"], selected: [feeds[1]], direct: true });
  expect(
    planQuick("Lazada", parseRequest("tai nghe lượt bán tăng"), feeds).direct,
  ).toBe(true);
  expect(
    planQuick("Lazada", parseRequest("tai nghe dưới 200k"), feeds).direct,
  ).toBe(false);
  expect(() =>
    planQuick("Shopee", parseRequest("lượt bán tăng"), [feeds[0]]),
  ).toThrow();
});

test("Chỉ chọn riêng Shopee mới tự chuyển sang tìm qua máy chủ đã bật", () => {
  expect(primaryRoute("Shopee", false, false)).toBe("saved");
  expect(primaryRoute("Shopee", true, false)).toBe("shopee");
  expect(primaryRoute("Shopee", false, true)).toBe("shopee");
  for (const growth of [true, false]) {
    expect(primaryRoute("Tổng hợp", true, growth)).toBeUndefined();
    expect(primaryRoute("Lazada", true, growth)).toBe("saved");
    expect(primaryRoute("Cả hai", true, growth)).toBe("saved");
  }
});
