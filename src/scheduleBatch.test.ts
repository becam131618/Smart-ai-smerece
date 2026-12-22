import { reviewSchedule } from "./scheduleCheck";
import { businessAlerts } from "./businessAlerts";
import { test, expect, vi } from "vitest";
import { seed } from "./seed";
import { compose } from "./content";
import { schema } from "./model";
import {
  retryTargets,
  scheduleTargets,
  readTargets,
  mergeReadings,
} from "./scheduleBatch";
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

test("Lưu riêng lỗi truy cập, giữ giá cũ và không thử lại hàng đã ngừng bán", async () => {
  const data = setup();
  const old = {
    code: a.code,
    url: a.url,
    stock: "in" as const,
    price: a.price,
    checked: 90,
    archive: false,
  };
  data.scheduleChecks = [old];
  expect(
    schema.parse({ ...data, scheduleFailures: undefined }).scheduleFailures,
  ).toEqual([]);
  const attempts = await readTargets(
    [a, b],
    new AbortController().signal,
    vi.fn(),
    undefined,
    vi
      .fn()
      .mockRejectedValueOnce(Error("Bị chặn"))
      .mockResolvedValueOnce({
        ...batch,
        market: "Lazada",
        rows: [],
        unavailable: ["LZ-456-700"],
      }),
  );
  const saved = schema.parse(
    JSON.parse(
      JSON.stringify({ ...data, ...mergeReadings(data, attempts, 100).patch }),
    ),
  );
  expect(retryTargets(saved)).toEqual([a]);
  expect(saved.scheduleChecks).toContainEqual(old);
  expect(saved.posts.map((p) => p.approved)).toEqual([false, true, true]);
  expect(
    businessAlerts(saved, [], 100).find((row) => row.code === a.code)?.detail,
  ).toContain("Chưa đọc được nguồn");
  const read = vi.fn().mockResolvedValue(batch);
  const retry = await readTargets(
    retryTargets(saved),
    new AbortController().signal,
    vi.fn(),
    undefined,
    read,
  );
  expect(read).toHaveBeenCalledTimes(1);
  expect(read.mock.calls[0][4]).toBe(a.url);
  const fixed = { ...saved, ...mergeReadings(saved, retry, 200).patch };
  expect(retryTargets(fixed)).toEqual([]);
  expect(fixed.scheduleChecks.find((c) => c.code === "B")?.stock).toBe("out");
  expect(fixed.posts[0].approved).toBe(false);
});
test("Không nhân đôi lỗi, bỏ liên kết đổi và lịch đã xong, xóa lỗi khi đọc bản lưu đúng mã", () => {
  let data = setup();
  for (const at of [100, 200]) {
    data = {
      ...data,
      ...mergeReadings(
        data,
        [
          { p: a, failedAt: at },
          { p: b, failedAt: at },
        ],
        at,
      ).patch,
    };
  }
  expect(data.scheduleFailures.map((f) => f.at)).toEqual([200, 200]);
  const fromFile = { ...data, ...reviewSchedule(data, a, batch, 300, true) };
  expect(retryTargets(fromFile)).toEqual([b]);
  expect(
    retryTargets({
      ...fromFile,
      products: [a, { ...b, url: "https://shopee.vn/product/55/66" }],
    }),
  ).toEqual([]);
  fromFile.posts[0].completed = 400;
  expect(retryTargets(fromFile)).toEqual([]);
});
test("Tệp thiếu mã không tạo lỗi mạng, quét dở không xóa lỗi chưa thử", async () => {
  const data = setup();
  data.scheduleFailures = [{ code: b.code, url: b.url, at: 100 }];
  const [missing] = await readTargets(
    [a],
    new AbortController().signal,
    vi.fn(),
    [{ ...batch, rows: [] }],
  );
  expect(mergeReadings(data, [missing], 200).patch).toBeUndefined();
  const partial = mergeReadings(data, [{ p: a, failedAt: 200 }], 200);
  expect(retryTargets({ ...data, ...partial.patch })).toEqual([a, b]);
});
