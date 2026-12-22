import { expect, test } from "vitest";
import { inspectReplacement, repairSource, replacement } from "./sourceRepair";
import { seed } from "./seed";
import { compose } from "./content";
import { schema, type Product } from "./model";
import type { PublicBatch } from "./publicMarket";

const p = {
  code: "SHOP1",
  url: "https://shopee.vn/product/1/2",
  name: "Đèn",
  category: "Gia dụng",
  price: 150000,
};
const url = "https://shopee.vn/den-i.1.2";
const batch: PublicBatch = {
  market: "Shopee",
  rows: [{ p: { ...p, code: "SH-1-2", url } }],
  invalid: 0,
  unavailable: [],
  diagnostic: "",
  source: "Thử",
};
function setup(item: Product = p) {
  const data = seed();
  data.products.push(item);
  const source = { ...compose(item, "Bài Facebook", "", ""), approved: true };
  data.drafts = [source];
  const post = {
    id: "post",
    channel: "Facebook" as const,
    source,
    approved: true,
    at: 3000,
  };
  data.posts = [
    post,
    { ...post, id: "done", completed: 2000, mode: "Thủ công" },
  ];
  data.scheduleFailures = [{ code: item.code, url: item.url, at: 1 }];
  return data;
}
test("Chặn sai sàn, cửa hàng, mã sản phẩm, địa chỉ mơ hồ và link rút gọn", () => {
  for (const raw of [
    p.url,
    "https://shopee.vn/product/3/2",
    url + "3",
    url + "-i.3.4",
    "https://vn.shp.ee/a",
    "https://lazada.vn/products/den-i2.html",
    "https://shopee.vn.example.com/product/1/2",
    "https://user@shopee.vn/product/1/2",
    url + "?modelid=9",
  ]) {
    expect(() => replacement(p, raw)).toThrow();
  }
  expect(() => replacement({ ...p, code: "SH-2-2" }, url)).toThrow();
  expect(replacement(p, url + "?utm=x#ref").url).toBe(url);
});
test("Giữ mã phân loại Shopee và Lazada", () => {
  const variant = { ...p, url: p.url + "?model_id=8" };
  expect(replacement(variant, url + "?modelid=8&ref=test").url).toBe(
    url + "?modelid=8",
  );
  for (const query of ["", "?modelid=9", "?modelid=8&model_id=9"])
    expect(() => replacement(variant, url + query)).toThrow();
  const laz = {
    ...p,
    url: "https://www.lazada.vn/products/den-i456-s700.html",
  };
  const next = "https://lazada.vn/products/den-moi-i456-s700.html";
  expect(replacement(laz, next).url).toBe(next);
  expect(() => replacement(laz, next.replace("700", "701"))).toThrow();
  expect(() => replacement(laz, next.replace("-s700", ""))).toThrow();
});
test("Không lưu nguồn sai, hết hàng, quá hạn xem trước hoặc vừa thay đổi", () => {
  const data = setup();
  for (const page of [
    { ...batch, unavailable: ["SH-1-2"] },
    { ...batch, rows: [] },
    {
      ...batch,
      rows: [
        { p: { ...batch.rows[0].p, url: url + "3" } },
        { p: { ...batch.rows[0].p, code: "SH-1-23" } },
      ],
    },
    { ...batch, rows: [{ p: { ...batch.rows[0].p, url: url + "3" } }] },
  ])
    expect(() => inspectReplacement(p, url, page, 100, false)).toThrow();
  const preview = inspectReplacement(p, url, batch, 100, false);
  expect(() => repairSource(data, preview, 300101)).toThrow();
  expect(() =>
    repairSource({ ...data, scheduleFailures: [] }, preview, 101),
  ).toThrow();
  expect(() =>
    repairSource({ ...data, products: [{ ...p }] }, preview, 101),
  ).toThrow();
  expect(data.products.at(-1)?.url).toBe(p.url);
});
test("Cập nhật liên kết bài, yêu cầu duyệt lại và giữ nhật ký", () => {
  const data = setup();
  const patch = repairSource(
    data,
    inspectReplacement(p, url, batch, 100, true),
    102,
  );
  const saved = schema.parse({ ...data, ...patch });
  expect(saved.products.at(-1)).toEqual({ ...p, url });
  expect(saved.posts[1]).toEqual(data.posts[1]);
  expect(saved.posts[0].approved).toBe(false);
  expect(saved.drafts[0]).toMatchObject({ link: url, approved: false });
  expect(saved.scheduleChecks[0]).toMatchObject({ url, archive: true });
  expect(saved.scheduleFailures).toEqual([]);
});
test("Không thay link tiếp thị hoặc giá kho, chặn lịch khi giá nguồn thay đổi", () => {
  const item = {
    ...p,
    affiliate: { url: "https://s.shopee.vn/test", network: "Shopee", rate: 10 },
  };
  const data = setup(item);
  const patch = repairSource(
    data,
    inspectReplacement(item, url, batch, 100, false),
    101,
  );
  expect(patch.posts[0].approved).toBe(true);
  expect(patch.drafts).toEqual(data.drafts);
  const updated = repairSource(
    data,
    inspectReplacement(
      item,
      url,
      { ...batch, rows: [{ p: { ...batch.rows[0].p, price: 140000 } }] },
      100,
      false,
    ),
    101,
  );
  expect(updated.posts[0].approved).toBe(false);
  expect(updated.products.at(-1)).toEqual({ ...item, url });
});
