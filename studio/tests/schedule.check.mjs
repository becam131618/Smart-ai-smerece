import test from "node:test";
import assert from "node:assert/strict";
import { campaignEnd, schedule } from "../lib/schedule.ts";

const start = "2028-02-23";
test("Tính cả ngày đầu và ngày nhuận, loại khoảng sai", () => {
  assert.equal(campaignEnd(start, 7), "2028-02-29");
  assert.equal(campaignEnd("2027-02-29", 14), null);
  assert.equal(campaignEnd("9999-12-25", 30), null);
  assert.equal(schedule({ start, end: "2028-02-22" }), null);
});

test("Chia đủ từng đồng qua các tuần và giữ ngày tùy chọn", () => {
  for (const days of [7, 14, 30]) {
    const end = campaignEnd(start, days);
    for (const total of [0, 3, 10000, 999999999999]) {
      const rows = [];
      for (let week = 0; week < Math.ceil(days / 7); week++)
        rows.push(...schedule({ start, end }, String(total), week).rows);
      assert.equal(new Set(rows.map(row => row.date)).size, days);
      assert.equal(rows.at(-1).date, end);
      assert.equal(rows.reduce((sum, row) => sum + row.budget, 0), total);
      assert.equal(rows[0].budget, Math.ceil(total / days));
    }
  }
  assert.equal(schedule({ start, end: start }).rows[0].budget, null);
});

test("Năm kênh có định dạng sản xuất riêng", () => {
  const actions = ["Facebook", "TikTok", "Zalo", "Website", "YouTube"].map(channel =>
    schedule({ start, end: campaignEnd(start, 7), channel }).rows[0].action);
  assert.equal(new Set(actions).size, 5);
});
