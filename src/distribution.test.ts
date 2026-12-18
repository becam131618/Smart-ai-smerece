import { expect, test } from "vitest";
import { compose } from "./content";
import { seed } from "./seed";
import { adviseFromArticle } from "./services";
import {
  channelFor,
  consultation,
  relatedPosts,
  scheduleDraft,
} from "./distribution";
import { state } from "./schedule";
function example() {
  const data = seed();
  const p = data.products[0];
  p.origin = "Tự nhập";
  p.url = "https://example.org/original";
  p.affiliate = { network: "Thử", url: "https://example.org/link", rate: 10 };
  const draft = { ...compose(p, "Kịch bản TikTok", "", ""), approved: true };
  data.drafts = [draft];
  return { data, p, draft };
}
test("Lịch theo đúng kênh, không tự duyệt, tránh đặt trùng cùng bài", () => {
  const { data, draft } = example();
  expect(channelFor(draft)).toBe("TikTok");
  expect(channelFor({ ...draft, format: "YouTube Shorts" })).toBe(
    "YouTube Shorts",
  );
  data.posts = scheduleDraft(data, draft, "TikTok", 123000);
  const post = data.posts[0];
  expect(state(data, post, 1000)).toBe("Chờ duyệt");
  expect(consultation(data, draft.id, post)).toBeUndefined();
  expect(() => scheduleDraft(data, draft, "TikTok", 300000)).toThrow(
    /đã có lịch/,
  );
  data.posts = scheduleDraft(data, draft, "Facebook", 450000);
  expect(relatedPosts(data, draft)).toHaveLength(2);
  expect(relatedPosts(data, { ...draft, id: "other" })).toHaveLength(0);
  expect(data.posts.every((item) => !item.approved)).toBe(true);
});
test("Không dùng sai phiên bản dù lịch đã chạy", () => {
  const { data, draft, p } = example();
  const post = {
    ...scheduleDraft(data, draft, "TikTok", 120000)[0],
    approved: true,
    completed: 130000,
  };
  expect(consultation(data, draft.id, post)?.product.affiliate?.url).toBe(
    p.affiliate?.url,
  );
  data.drafts = [{ ...draft, body: "Đổi nội dung" }];
  expect(consultation(data, draft.id, post)).toBeUndefined();
  expect(() => scheduleDraft(data, draft, "Facebook", 150000)).toThrow();
  data.drafts = [draft];
  p.price++;
  expect(consultation(data, draft.id)).toBeUndefined();
  p.price--;
  p.affiliate = undefined;
  expect(consultation(data, draft.id)).toBeUndefined();
});
test("Giữ ngữ cảnh và tách sản phẩm mẫu khi tư vấn theo bài", () => {
  const { data, p } = example();
  const alternative = {
    ...p,
    name: "Tai nghe mini",
    code: "OTHER",
    price: 220000,
  };
  const pool = [...data.products, alternative];
  expect(
    adviseFromArticle("Mẫu trong bài giá bao nhiêu?", pool, p, [alternative])
      .matches,
  ).toEqual([p]);
  expect(adviseFromArticle("Có mẫu nào rẻ hơn?", pool, p).matches).toEqual([
    alternative,
  ]);
  expect(
    adviseFromArticle("So sánh với mẫu trong bài", pool, p, [alternative])
      .matches,
  ).toEqual([p, alternative]);
  expect(adviseFromArticle("SP099", pool, p).matches).toEqual([]);
  expect(adviseFromArticle("Dưới 300k", pool, p).matches).toEqual([
    alternative,
  ]);
  expect(adviseFromArticle("Còn hàng không?", pool, p).reply).toContain(
    "chưa xác minh",
  );
});
test("Từ chối nháp chưa duyệt, đã xóa hoặc câu lệnh tạo ảnh", () => {
  const { data, draft } = example();
  for (const drafts of [
    [],
    [{ ...draft, approved: false }],
    [{ ...draft, format: "Câu lệnh tạo ảnh" as const }],
  ]) {
    expect(consultation({ ...data, drafts }, draft.id)).toBeUndefined();
    expect(() =>
      scheduleDraft({ ...data, drafts }, draft, "TikTok", 123000),
    ).toThrow();
  }
});
