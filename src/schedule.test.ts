import { expect, test } from "vitest";
import { seed } from "./seed";
import { compose } from "./content";
import { schema } from "./model";
import { available, plan, simulate, state } from "./schedule";
function fixture() {
  const data = seed();
  const d = {
    ...compose(data.products[0], "Bài Facebook", "", ""),
    approved: true,
  };
  data.drafts = [d];
  data.posts = plan(data, d, ["Facebook", "TikTok"], 120000);
  return data;
}
test("Chỉ chạy đúng hạn, đã duyệt và không lặp", () => {
  const data = fixture();
  data.posts[0].approved = true;
  expect(simulate(data, 119999, "Tự động")).toEqual(data.posts);
  data.posts = simulate(data, 120000, "Thủ công");
  expect(data.posts[0].completed).toBe(120000);
  expect(data.posts[1].completed).toBeUndefined();
  expect(simulate(data, 180000, "Tự động")).toEqual(data.posts);
  expect(schema.parse(JSON.parse(JSON.stringify(data)))).toEqual(data);
});
test("Giữ an toàn khi kho, bản gốc hoặc trạng thái duyệt thay đổi", () => {
  const data = fixture();
  const p = data.posts[0];
  p.approved = true;
  const d = data.drafts[0];
  for (const changed of [
    { ...d, body: "Khác" },
    { ...d, approved: false },
    { ...d, updated: d.updated + 1 },
  ]) {
    expect(state({ ...data, drafts: [changed] }, p, 120000)).toBe(
      "Cần lập lại",
    );
  }
  expect(state({ ...data, drafts: [] }, p, 120000)).toBe("Cần lập lại");
  data.products[0].url = "https://example.org/";
  expect(state(data, p, 120000)).toBe("Cần lập lại");
});
test("Chặn trùng lịch, đổi lịch phải duyệt lại", () => {
  const data = fixture();
  const d = data.drafts[0];
  expect(() => plan(data, d, ["Facebook"], 121000)).toThrow();
  data.posts[0].approved = true;
  const edited = plan(data, d, ["Zalo"], 180000, data.posts[0].id);
  expect(edited).toHaveLength(2);
  expect(edited[0].approved).toBe(false);
  expect(available(data, { ...d, format: "Câu lệnh tạo ảnh" })).toBe(false);
  expect(schema.parse({ ...data, posts: undefined }).posts).toEqual([]);
});
test("Không ghi đè nhật ký khi bài vừa chạy trong lúc sửa", () => {
  const data = fixture();
  data.posts[0].approved = true;
  data.posts = simulate(data, 120000, "Tự động");
  expect(() =>
    plan(data, data.drafts[0], ["Zalo"], 180000, data.posts[0].id),
  ).toThrow();
});
