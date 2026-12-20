import { test, expect } from "vitest";
import { sourceAssignment, sourceBrief, rememberChecks } from "./sourceBrief";
import { parseFeed, type Feed } from "./marketFeeds";
import { seed } from "./seed";
import { schema } from "./model";
import type { Watch } from "./watch";

const now = Date.parse("2026-06-18T04:00:00Z");
const items = parseFeed(
  "Lazada",
  "SKU,Product Name,Product URL,Sale Price,Main Image,Commission Rate,Sold Previous 7d,Sold 7d,Period End\nA,Đèn,https://lazada.vn/products/den-i123.html,120000,https://example.org/den.jpg,10%,20,40,2026-06-17",
  now,
);
const file: Feed = { market: "Lazada", items, at: now, count: 1 };
const live: Feed = {
  market: "Lazada",
  url: "https://example.org/laz.csv",
  count: 1,
  at: now - 50,
};
const watch: Watch = {
  config: { query: "", mode: "feeds", url: "" },
  at: now,
  offers: items,
  warnings: [],
  added: [],
  changed: [],
  feedKey: JSON.stringify([["Lazada", live.url]]),
};

test("Ưu tiên hàng chưa có trong kho, loại tệp cũ và mốc giá quá hạn", () => {
  expect(sourceBrief([file], undefined, [], now)[0].detail).toContain(
    "20 → 40",
  );
  expect(sourceBrief([file], undefined, [items[0].p], now)[0].priority).toBe(6);
  expect(sourceBrief([file], undefined, [], now + 86400000)[0].priority).toBe(
    1,
  );
  const stale = {
    ...file,
    items: [{ p: { ...items[0].p, sourceUpdatedAt: "2026-06-12T00:00:00Z" } }],
  };
  expect(sourceBrief([stale], undefined, [], now)[0].priority).toBe(1);
});
test("Không đề xuất lại ảnh chụp cũ khi quét lỗi, đổi nguồn hoặc sang ngày", () => {
  expect(sourceBrief([live], watch, [], now)[0].priority).toBe(2);
  expect(
    sourceBrief([live], { ...watch, failedAt: now + 1 }, [], now + 1)[0]
      .priority,
  ).toBe(0);
  rememberChecks([live], { Lazada: { error: "HTTP 403" } }, now + 2);
  expect(sourceBrief([live], watch, [], now + 2)[0].detail).toBe("HTTP 403");
  expect(
    sourceBrief([{ ...live, at: now + 3 }], watch, [], now + 3)[0].priority,
  ).toBe(3);
  expect(sourceBrief([live], undefined, [], now + 86400000)[0].priority).toBe(
    3,
  );
});
test("Giao một lần, lưu lịch sử hai nhân viên và tôn trọng tạm dừng", () => {
  const data = seed();
  const [row] = sourceBrief([file], undefined, [], now);
  const patch = sourceAssignment(data, row, now)!;
  expect(patch.tasks[0]).toMatchObject({
    agent: 1,
    stage: "Đang làm",
    review: "Chờ duyệt",
    result: expect.stringContaining("20 → 40"),
  });
  for (const i of [0, 1])
    expect(patch.agents[i].history[0]).toContain("Lazada");
  const next = schema.parse({ ...data, ...patch });
  expect(sourceAssignment(next, row, now)).toBeUndefined();
  data.agents[1].active = false;
  expect(sourceAssignment(data, row, now)).toBeUndefined();
});
