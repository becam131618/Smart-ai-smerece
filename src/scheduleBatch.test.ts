import { test, expect, vi } from "vitest";
import { seed } from "./seed";
import { compose } from "./content";
import { schema } from "./model";
import { scheduleTargets, readTargets, mergeReadings } from "./scheduleBatch";
import { combinePages } from "./localPages";
import type { PublicBatch } from "./publicMarket";

const a = {
  code: "A",
  name: "Đèn",
  category: "Gia dụng",
  price: 150000,
  url: "https://shopee.vn/product/12/34",
};
const b = {
  ...a,
  code: "B",
  url: "https://www.lazada.vn/products/den-i456-s700.html",
};
const batch: PublicBatch = {
  market: "Shopee",
  rows: [{ p: { ...a, code: "SH-12-34" } }],
  unavailable: [],
  source: "Thử",
  invalid: 0,
  diagnostic: "",
};
function setup() {
  const data = seed();
  data.products = [b, a];
  data.drafts = data.products.map((p) => ({
    ...compose(p, "Bài Facebook", "", ""),
    approved: true,
  }));
  data.posts = data.drafts.map((source, i) => ({
    source,
    id: String(i),
    at: 2000 - i * 1000,
    channel: "Facebook",
    approved: true,
  }));
  data.posts.push({ ...data.posts[1], id: "2", channel: "Zalo" });
  return data;
}
test("Ưu tiên giờ đăng gần nhất, bỏ lịch đã xong, liên kết ngắn và mẫu", () => {
  const data = setup();
  expect(scheduleTargets(data)).toEqual([a, b]);
  data.posts[0].completed = 3000;
  expect(scheduleTargets(data)).toEqual([a]);
  data.products = [{ ...a, url: "https://vn.shp.ee/test" }];
  expect(scheduleTargets(data)).toEqual([]);
  data.products = [{ ...a, origin: "Mẫu" }];
  expect(scheduleTargets(data)).toEqual([]);
});
test("Đọc một lần cho cùng mã sàn, nguồn lỗi giữ kết quả cũ, không chạm lịch hoàn thành", async () => {
  const data = setup();
  data.scheduleChecks = [
    {
      code: "B",
      url: b.url,
      checked: 100,
      price: b.price,
      archive: false,
      stock: "in",
    },
  ];
  const read = vi
    .fn()
    .mockRejectedValueOnce(Error("Lỗi mạng"))
    .mockResolvedValueOnce({ ...batch, unavailable: ["SH-12-34"] });
  const progress = vi.fn();
  const rows = await readTargets(
    [b, a, { ...a, code: "C" }],
    new AbortController().signal,
    progress,
    undefined,
    read,
  );
  expect(read).toHaveBeenCalledTimes(2);
  expect(progress).toHaveBeenLastCalledWith(3);
  data.posts[1].completed = 3000;
  const { patch, results } = mergeReadings(data, rows, 4000);
  expect(results[0].error).toBe("Lỗi mạng");
  expect(results[2].error).toBeTruthy();
  expect(patch!.posts.map((p) => p.approved)).toEqual([true, true, false]);
  expect(patch!.scheduleChecks[1]).toEqual(data.scheduleChecks[0]);
  expect(schema.parse({ ...data, ...patch }).scheduleChecks).toHaveLength(2);
});
test("Dừng sau trang đang đọc, từ chối sản phẩm đã đổi trong lúc chờ", async () => {
  const data = setup();
  const controller = new AbortController();
  const read = vi.fn().mockResolvedValue(batch);
  const rows = await readTargets(
    [a, b],
    controller.signal,
    () => controller.abort(),
    undefined,
    read,
  );
  expect(rows).toHaveLength(1);
  expect(read).toHaveBeenCalledTimes(1);
  expect(mergeReadings(data, rows, 3000).patch).toBeDefined();
  data.products = [{ ...a, price: 140000 }, b];
  expect(mergeReadings(data, rows, 3000).patch).toBeUndefined();
});
test("Tệp trùng lấy hạn sớm hơn, không suy diễn tồn kho, bỏ giá xung đột", async () => {
  const page = (price: number, validUntil: number, inStock: boolean) => ({
    ...batch,
    rows: [
      {
        p: { ...batch.rows[0].p, price },
        publicTerms: { validUntil, inStock },
      },
    ],
  });
  const read = vi.fn();
  const early = page(a.price, 1000, false),
    late = page(a.price, 4000, true);
  for (const files of [
    [early, late],
    [late, early],
    [early, page(90000, 2000, true)],
  ]) {
    const rows = await readTargets(
      [a, b],
      new AbortController().signal,
      vi.fn(),
      combinePages(files).batches,
      read,
    );
    if (files[1].rows[0].p.price !== a.price)
      expect(rows[0].error).toBeTruthy();
    else
      expect(rows[0].check).toMatchObject({
        stock: "unknown",
        until: 1000,
        archive: true,
      });
    expect(rows[1].error).toBeTruthy();
  }
  expect(read).not.toHaveBeenCalled();
});
