import { test, expect } from "vitest";
import { bundle, slot } from "./campaign";
import { seed } from "./seed";
import { schema } from "./model";
import { available } from "./schedule";
test("Bốn nháp, ba kênh, không đăng tư vấn", () => {
  const data = seed();
  const start = new Date(2026, 11, 31, 18).getTime();
  data.drafts = bundle(data.products[0], start, "", "");
  const saved = schema.parse(JSON.parse(JSON.stringify(data)));
  expect(saved.drafts.map((d) => slot(d)?.channel)).toEqual([
    "Facebook",
    "TikTok",
    "YouTube Shorts",
    undefined,
  ]);
  expect(slot(saved.drafts[2])?.at).toBe(new Date(2027, 0, 2, 18).getTime());
  expect(saved.drafts.every((d) => !d.approved)).toBe(true);
  expect(available(saved, { ...saved.drafts[3], approved: true })).toBe(false);
  expect(saved.posts).toHaveLength(0);
});
test("Từ chối liên kết trong yêu cầu", () =>
  expect(() =>
    bundle(seed().products[0], Date.now(), "https://example.org", ""),
  ).toThrow());
