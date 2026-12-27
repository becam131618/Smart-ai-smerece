import test from "node:test";
import assert from "node:assert/strict";
import { dailyContent } from "../lib/daily-content.ts";

test("Bảy ngày có chủ đề bài đăng và cảnh quay khác nhau", () => {
  const drafts = Array.from({ length: 7 }, (_, index) =>
    dailyContent("Tai nghe", "TikTok", "So sánh lựa chọn", index));
  for (const key of ["headline", "body", "script"])
    assert.equal(new Set(drafts.map(d => d[key])).size, 7);
  for (const draft of drafts) {
    assert.match(draft.script, /Tai nghe/);
    assert.match(draft.body, /so sánh lựa chọn/);
  }
});

test("Lời kêu gọi phù hợp từng kênh", () => {
  const channels = ["Facebook", "TikTok", "YouTube", "Website", "Zalo"];
  assert.equal(new Set(channels.map(c => dailyContent("A", c, "B", 0).cta)).size, 5);
});

test("Lấy bản mới nhất đúng ngày và chiến dịch dù thứ tự khóa thay đổi", async () => {
  const { latestContent } = await import("../lib/daily-content.ts");
  const campaign = { name: "A", channel: "TikTok" };
  const first = { campaign, date: "2027-01-01", number: 1 };
  const latest = { ...first, number: 2 };
  const library = [first, latest, { ...first, date: "2027-01-02" },
    { ...first, campaign: { ...campaign, name: "B" } }];
  assert.equal(latestContent(library, { channel: "TikTok", name: "A" }, first.date), latest);
  assert.equal(latestContent(library, campaign, "2027-01-03"), undefined);
});

test("Lịch xếp theo ngày giờ, giữ chỉ số gốc và chỉ lấy bản đã duyệt", async () => {
  const { publicationList } = await import("../lib/daily-content.ts");
  const entry = (day, time) => ({ status: "approved", publication: { day, time } });
  const list = publicationList([entry("2027-01-03", "10:00"), { status: "approved" },
    entry("2027-01-02", "12:30"), entry("2027-01-02", "08:00"),
    { ...entry("2027-01-01", "09:00"), status: "pending" }]);
  assert.deepEqual(list.map(row => row.index), [3, 2, 0]);
});
