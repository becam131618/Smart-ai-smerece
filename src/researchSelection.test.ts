import { test, expect } from "vitest";
import { assignPicks, researchPicks } from "./researchSelection";
import { rankPublic, researchNote } from "./publicResearch";
import { schema } from "./model";
import { seed } from "./seed";
import type { Offer } from "./discovery";
const now = Date.parse("2026-06-12T03:00:00Z");
function offer(id: number, current?: number): Offer {
  return {
    p: {
      origin: "Danh mục",
      name: "Tai nghe " + id,
      code: "SH-1-" + id,
      price: 100000,
      category: "Công nghệ",
      url: "https://shopee.vn/product/1/" + id,
      photo: "https://down-vn.img.susercontent.com/file/a",
      weeklySales:
        current == null
          ? undefined
          : { previous: 20, current, end: "2026-06-11" },
    },
    rating: 4.7,
    reviews: 45,
  };
}
test("Ưu tiên mức tăng tuyệt đối rồi đến đánh giá, bỏ mã trùng và sản phẩm trong kho", () => {
  const data = schema.parse(seed());
  data.products.push(offer(5).p);
  const rows = [
    offer(1),
    offer(2, 26),
    offer(3, 38),
    offer(4),
    offer(5, 70),
    offer(3, 38),
  ];
  const picks = researchPicks(data, rankPublic(rows, now), now);
  expect(picks.map((p) => p.code)).toEqual(["SH-1-3", "SH-1-2", "SH-1-1"]);
  expect(picks[0].reason).toContain("20 → 38");
  expect(picks[2].reason).toContain("45 đánh giá");
});
test("Không suy diễn từ tổng đã bán, điểm thấp, dữ liệu cũ hay lượt bán giảm", () => {
  const data = schema.parse(seed());
  const rows = [
    { ...offer(1), sold: 9000, reviews: 19 },
    { ...offer(2, 90), rating: 4.4 },
    offer(3, 10),
    { ...offer(4, 90), reviews: 0 },
  ];
  expect(researchPicks(data, rows, now + 8 * 86400000)).toHaveLength(1);
  expect(researchPicks(data, rows.slice(0, 3), now)).toHaveLength(0);
  expect(researchNote(rows[2], now).result).not.toContain("Chưa đủ 20");
  expect(assignPicks(data, [rows[3]], now + 8 * 86400000)).toBeUndefined();
});
test("Giao một lần, giữ thứ tự, không trùng và không tự nhập kho", () => {
  const data = schema.parse(seed());
  const rows = [offer(1, 60), offer(2), offer(3)];
  const patch = assignPicks(data, rows, now);
  const saved = schema.parse(JSON.parse(JSON.stringify({ ...data, ...patch })));
  expect(saved.tasks.slice(0, 3).map((t) => t.publicListing?.code)).toEqual(
    rows.map((r) => r.p.code),
  );
  expect(
    saved.tasks
      .slice(0, 3)
      .every((t) => t.agent === 1 && t.review === "Chờ duyệt"),
  ).toBe(true);
  expect(saved.agents[1].history.length).toBe(
    data.agents[1].history.length + 3,
  );
  expect(saved.products).toEqual(data.products);
  expect(assignPicks(saved, rows, now)).toBeUndefined();
  data.agents[1].active = false;
  expect(assignPicks(data, rows, now)).toBeUndefined();
});
