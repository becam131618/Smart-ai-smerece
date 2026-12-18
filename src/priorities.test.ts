import { expect, test } from "vitest";
import { seed } from "./seed";
import { compose } from "./content";
import { daily } from "./daily";
import { priorities, spotlight } from "./priorities";
import { dailyPicks, snapshotWatch } from "./watch";
import { today } from "./business";

const at = new Date(2026, 4, 21, 12).getTime();
test("Hẹn quá hạn, lịch đến hạn, hẹn hôm nay rồi bản nháp", () => {
  const d = seed();
  const c = {
    name: "Tên thử",
    contact: "Số riêng",
    need: "",
    interest: "",
    notes: [],
    phase: "Mới" as const,
    follow: today(at),
  };
  d.customers = [
    { ...c, id: "today" },
    { ...c, id: "late", follow: "2025-01-01" },
    { ...c, id: "stop", phase: "Ngừng chăm sóc" },
  ];
  const source = {
    ...compose(d.products[0], "Bài Facebook", "", ""),
    approved: true,
  };
  d.drafts = [source, compose(d.products[1], "Bài Facebook", "", "")];
  d.posts = [{ id: "post", at, channel: "Facebook", source, approved: true }];
  const list = priorities(d, daily(d, at), at);
  expect(list.map((x) => x.id)).toEqual([
    "late",
    "post",
    "today",
    d.drafts[1].id,
  ]);
  expect(JSON.stringify(list)).not.toContain("Số riêng");
});
test("Chỉ đưa kết quả cần xem vào hàng đợi, ưu tiên việc bị trả lại", () => {
  const d = seed();
  expect(priorities(d, daily(d, at), at)).toEqual([]);
  d.tasks[0].result = "Kết quả";
  d.tasks[1].review = "Từ chối";
  expect(priorities(d, daily(d, at), at).map((r) => r.id)).toEqual(["1", "0"]);
});
test("Ưu tiên tăng theo tuần, bỏ hàng cũ, điểm thấp, hết hạn và đã lưu", () => {
  const p = {
    ...seed().products[0],
    origin: "Danh mục" as const,
    url: "https://shopee.vn/product/1/2",
    feedCommission: 10,
    weeklySales: { previous: 10, current: 25, end: "2026-05-20" },
  };
  const make = (rating: number, ends?: number) =>
    snapshotWatch(
      { mode: "file", url: "", query: "" },
      [{ p, rating, shopee: { max: p.price, ends } }],
      [],
      at,
    );
  const w = make(4.9);
  expect(spotlight(dailyPicks(w, [], at))?.reason).toContain("10%");
  expect(spotlight(dailyPicks(w, [p], at))).toBeUndefined();
  expect(spotlight(dailyPicks(w, [], at + 86400000))).toBeUndefined();
  expect(spotlight(dailyPicks(make(3), [], at))).toBeUndefined();
  expect(
    spotlight(dailyPicks(make(5, at + 500), [], at + 501)),
  ).toBeUndefined();
});
