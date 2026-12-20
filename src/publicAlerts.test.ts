import { test, expect } from "vitest";
import { seed } from "./seed";
import { schema } from "./model";
import { bundle } from "./campaign";
import {
  publicAlerts,
  reviewPublicAlert,
  unavailableStatus,
} from "./publicAlerts";
const now = Date.now();
const item = {
  name: "Đèn",
  category: "Gia dụng",
  code: "SHOP01",
  url: "https://shopee.vn/product/12/34",
  price: 150000,
  origin: "Danh mục" as const,
};
const offers = [
  {
    p: {
      ...item,
      url: "https://shopee.vn/Den-i.12.34",
      code: "SH-12-34",
      price: 170000,
    },
  },
];
const draft = { ...bundle(item, now, "", "")[0], approved: true };
const post = {
  id: "1",
  source: draft,
  approved: true,
  channel: "Facebook",
  at: now,
};
const data = schema.parse({
  ...seed(),
  products: [item],
  drafts: [draft],
  posts: [post, { ...post, id: "2", completed: now }],
});
test("Chỉ tin trạng thái rõ ràng. Không thấy trong tìm kiếm không phải hết hàng", () => {
  expect(unavailableStatus("https://schema.org/OutOfStock")).toBe(true);
  expect(unavailableStatus("https://abc.example/OutOfStock")).toBe(false);
  expect(unavailableStatus("InStock")).toBe(false);
  expect(publicAlerts(data, [], [], now)).toEqual([]);
  expect(publicAlerts(data, [], ["SH-12-34"], now)[0].soldOut).toBe(true);
  expect(() =>
    reviewPublicAlert(data, item.code, offers, ["SH-12-34"], now, 170000),
  ).toThrow();
});
test("Khớp mã nguồn, cập nhật giá khi xác nhận, giữ lịch sử và thu hồi phê duyệt", () => {
  expect(publicAlerts(data, offers, [], now)[0]).toMatchObject({
    price: 170000,
    approved: 2,
  });
  expect(() =>
    reviewPublicAlert(data, item.code, offers, [], now, 1),
  ).toThrow();
  const next = schema.parse({
    ...data,
    ...reviewPublicAlert(data, item.code, offers, [], now, 170000),
  });
  expect(next.products[0].price).toBe(170000);
  expect(next.drafts[0]).toMatchObject({ price: 150000, approved: false });
  expect(next.posts.map((p) => p.approved)).toEqual([false, true]);
  expect(publicAlerts(next, offers, [], now)[0].stale).toBe(1);
  expect(
    reviewPublicAlert(data, item.code, [], ["SH-12-34"], now).products[0].price,
  ).toBe(150000);
});
test("Cảnh báo sai đích tiếp thị khi giá vẫn khớp", () => {
  const bad = {
    ...item,
    affiliate: {
      url: "https://shopee.vn/product/12/35",
      network: "Shopee",
      rate: 8,
    },
  };
  expect(
    publicAlerts({ ...data, products: [bad] }, [{ p: item }], [], now)[0]
      .warning,
  ).toBeTruthy();
});
