import { test, expect } from "vitest";
import { parseRequest } from "./discovery";
import { pickTopic, targetMarkets } from "./quickHunt";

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
