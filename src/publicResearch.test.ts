import { expect, test } from "vitest";
import {
  assignResearch,
  rankPublic,
  researchNote,
  publicRating,
} from "./publicResearch";
import { schema } from "./model";
import { seed } from "./seed";
const p = {
  code: "SH-1-2",
  name: "Tai nghe",
  category: "Công nghệ",
  origin: "Danh mục" as const,
  price: 100000,
  url: "https://shopee.vn/product/1/2",
  photo: "https://down-vn.img.susercontent.com/file/a",
};
const item = { p, rating: 4.5, reviews: 20 };
test("Đọc đúng thang điểm và yêu cầu số đánh giá", () => {
  const r = { ratingValue: "4.5", ratingCount: "20" };
  expect(publicRating(r)).toEqual({ rating: 4.5, reviews: 20 });
  for (const bad of [
    { bestRating: 10 },
    { ratingCount: 0 },
    { ratingCount: "20+" },
    { ratingValue: 6 },
    { ratingCount: null },
  ])
    expect(publicRating({ ...r, ...bad })).toBeUndefined();
});
test("Điểm thấp cần đối chiếu, không suy ra xu hướng từ tổng bán", () => {
  const weak = { ...item, rating: 4.2, reviews: 200 };
  const sold = { p, sold: 9999 };
  expect(rankPublic([weak, sold, { p }, item])).toEqual([
    item,
    sold,
    { p },
    weak,
  ]);
  expect(researchNote(sold).result).toContain("Chưa đủ số bán hai tuần");
  expect(researchNote({ ...item, reviews: 19 }).level).toBe(2);
});
test("Báo cáo lưu được, không thay kho, không trùng nhiệm vụ đang mở", () => {
  const data = schema.parse(seed());
  const next = schema.parse({
    ...data,
    ...assignResearch(data, item, Date.now()),
  });
  expect(next.tasks[0].publicListing).toEqual({
    code: p.code,
    name: p.name,
    category: p.category,
    url: p.url,
    photo: p.photo,
    price: p.price,
  });
  expect(next.tasks[0].review).toBe("Chờ duyệt");
  const backup = JSON.parse(JSON.stringify(next));
  expect(schema.parse(backup).tasks[0]).toEqual(next.tasks[0]);
  backup.tasks[0].publicListing.url = "https://shopee.vn/product/9/9";
  expect(schema.safeParse(backup).success).toBe(false);
  delete backup.tasks[0].publicListing;
  expect(schema.safeParse(backup).success).toBe(true);
  expect(next.products).toEqual(data.products);
  expect(assignResearch(next, item, Date.now())).toBeUndefined();
  data.agents[1].active = false;
  expect(assignResearch(data, item, Date.now())).toBeUndefined();
});
