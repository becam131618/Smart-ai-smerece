import { test, expect } from "vitest";
import { bundle } from "./campaign";
import { campaignDesk } from "./campaignDesk";
import { plan } from "./schedule";
import { seed } from "./seed";
import type { Product, Data } from "./model";
const now = Date.parse("2026-05-02T08:00:00+07:00");
const p: Product = {
  code: "SH-12-34",
  name: "Loa",
  price: 200000,
  url: "https://shopee.vn/product/12/34",
  category: "Âm thanh",
  origin: "Danh mục",
  weeklySales: { previous: 30, current: 50, end: "2026-05-01" },
};
function setup(): Data {
  const drafts = bundle(p, now + 86400000, "", "");
  return { ...seed(), products: [p], drafts, tasks: [] };
}
test("Tách hai chiến dịch cùng mã hàng và chỉ lấy nhiệm vụ mở", () => {
  const data = setup(),
    first = data.drafts[0].campaign!.id;
  data.drafts.push(...bundle(p, now + 200000000, "", ""));
  data.tasks = [
    {
      id: "1",
      campaignId: first,
      title: "Rà soát",
      time: "1",
      agent: 4,
      stage: "Đang làm",
      result: "",
    },
    {
      id: "2",
      campaignId: first,
      title: "Đã xong",
      time: "2",
      agent: 5,
      stage: "Hoàn thành",
      result: "",
    },
  ];
  const rows = campaignDesk(data, now);
  expect(rows).toHaveLength(2);
  expect(rows.map((r) => r.jobs.length)).toEqual([1, 0]);
  expect(rows[0].sales?.qualified).toBe(true);
  expect(campaignDesk(data, now + 9 * 86400000)[0].sales?.qualified).toBe(
    false,
  );
});
test("Đổi giá, xóa bản hoặc hết ưu đãi không gợi ý tăng trưởng", () => {
  const data = setup();
  data.products = [{ ...p, price: 1 }];
  expect(campaignDesk(data, now)[0]).toMatchObject({
    problem: "Thông tin kho đã thay đổi",
    sales: undefined,
  });
  data.products = [
    {
      ...p,
      shopeeInfo: {
        source: "API Shopee",
        ends: now + 2 * 86400000,
        checked: now,
      },
    },
  ];
  expect(campaignDesk(data, now)[0].problem).toContain("ưu đãi");
  data.products = [p];
  data.drafts.pop();
  expect(campaignDesk(data, now)[0].problem).toBe("Thiếu bản nháp");
});
test("Lịch chờ duyệt lên trước, đếm theo đúng kênh dự kiến", () => {
  const data = setup(),
    d = data.drafts[0];
  d.approved = true;
  data.posts = plan(data, d, ["TikTok"], now + 86400000);
  const row = campaignDesk(data, now)[0];
  expect(row.next?.status).toBe("Chờ duyệt");
  expect(row.unplanned).toHaveLength(3);
  expect(row.approved).toBe(1);
  expect(row.missing?.format).toBe("Kịch bản TikTok");
  data.posts[0].channel = "Facebook";
  expect(campaignDesk(data, now)[0].unplanned).toHaveLength(2);
});
