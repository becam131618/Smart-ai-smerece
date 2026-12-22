import { test, expect } from "vitest";
import { seed } from "./seed";
import { compose } from "./content";
import { reviewQueue, approveSchedule, todayWork } from "./reviewQueue";
const now = new Date(2026, 3, 20, 12).getTime();
function setup() {
  const data = seed();
  const p = data.products[0];
  const source = { ...compose(p, "Bài Facebook", "", ""), approved: true };
  data.drafts = [source];
  data.posts = [2, 1, 0].map((i) => ({
    id: String(i),
    approved: false,
    source,
    channel: "Facebook",
    at: now + i * 86400000,
  }));
  return data;
}
test("Xếp lịch theo giờ và giới hạn bảng hôm nay", () => {
  const data = setup();
  expect(reviewQueue(data, now).map((x) => x.post.id)).toEqual(["0", "1", "2"]);
  expect(
    todayWork(data, now)
      .filter((x) => x.page === 6)
      .map((x) => x.id),
  ).toEqual(["0"]);
  data.posts = approveSchedule(data, data.posts[0], now);
  data.posts[1].completed = now;
  expect(reviewQueue(data, now).map((x) => x.post.id)).toEqual(["0"]);
  expect(data.posts[2].approved).toBe(false);
});
test("Không duyệt lịch đến hạn, đã đổi, sai nội dung hoặc lỗi nguồn", () => {
  const data = setup();
  const post = data.posts[0];
  expect(() => approveSchedule(data, data.posts[2], now)).toThrow();
  expect(() => approveSchedule(data, { ...post }, now)).toThrow();
  const p = data.products[0];
  data.scheduleFailures = [{ code: p.code, url: p.url, at: now }];
  expect(reviewQueue(data, now)[0].status).toBe("Cần kiểm tra nguồn");
  expect(() => approveSchedule(data, post, now)).toThrow();
  data.drafts = [];
  expect(reviewQueue(data, now)[0].status).toBe("Cần lập lại");
  expect(() => approveSchedule(data, post, now)).toThrow();
});
