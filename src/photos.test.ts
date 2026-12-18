import { test, expect } from "vitest";
import { parseCatalog } from "./catalog";
import { illustration, matchingPhotos } from "./photos";
import { structuredListing } from "./pageInfo";
import { parseShare } from "./scout";
import { schema, photoSource, type Product } from "./model";
import { seed } from "./seed";

const url = "https://shop.example.org/p/1";
const photo = "https://img.example.org/1.jpg?v=2";
const item: Product = {
  code: "A1",
  name: "Quạt",
  price: 50000,
  category: "Gia dụng",
  url,
  origin: "Danh mục",
};
test("Đọc URL ảnh từ bảng và danh mục JSON của nhà cung cấp", () => {
  const table =
    "Mã sản phẩm\tTên sản phẩm\tGiá bán\tẢnh sản phẩm\tLink sản phẩm\nA1\tQuạt\t50000\t" +
    photo +
    "\t" +
    url;
  expect(parseCatalog(table).items[0]).toMatchObject({ photo, url });
  for (const extra of [
    { image_url: photo },
    { imageUrl: photo },
    { images: [{ src: photo }] },
    { thumbnail: photo },
    { image_link: photo },
    { photo: "http://invalid", image: photo },
  ]) {
    expect(
      parseCatalog(JSON.stringify([{ ...item, ...extra }])).items[0],
    ).toMatchObject({ photo, url });
  }
});
test("Không nhận nhầm ảnh với link mua, không lưu URL nguy hiểm", () => {
  expect(parseShare("Quạt " + photo + " " + url)).toMatchObject({ url, photo });
  expect(() => parseShare(photo)).toThrow();
  for (const src of [
    "javascript:alert(1)",
    "https://u:p@example.org",
    "http://example.org",
    "data:text/html,x",
    "",
  ]) {
    expect(photoSource.safeParse(src).success).toBe(false);
    expect(
      parseCatalog(JSON.stringify([{ ...item, photo: src }])).items[0].photo,
    ).toBeUndefined();
  }
});
test("JSON-LD lấy Product thay vì logo và xử lý URL tương đối", () => {
  expect(
    structuredListing(
      {
        "@graph": [
          { "@type": "Brand", image: photo },
          { "@type": "Product", image: [{ contentUrl: "/p/a.jpg" }] },
        ],
      },
      url,
    )?.photo,
  ).toBe("https://shop.example.org/p/a.jpg");
  expect(
    structuredListing({ "@type": "Product", image: "javascript:bad" }, url)
      ?.photo,
  ).toBeUndefined();
});
test("Mẫu cũ có ảnh riêng, không thay thế ảnh nguồn bằng minh họa", () => {
  const d = seed();
  expect(schema.parse(d).products.map(illustration)).toEqual(
    Array.from({ length: 20 }, (_, i) => i),
  );
  for (const patch of [
    { url },
    { origin: "Danh mục" as const },
    { photo },
    { code: "OTHER" },
  ]) {
    expect(illustration({ ...d.products[0], ...patch })).toBe(-1);
  }
  d.products = [
    { ...item, photo },
    { ...item, code: "A2", photo: "data:image/jpeg;base64,YQ==" },
  ];
  expect(schema.parse(JSON.parse(JSON.stringify(d))).products).toEqual(
    d.products,
  );
});
test("Đề nghị cập nhật ảnh khi khớp hàng, giữ nguyên giá và liên kết", () => {
  const other = { ...item, photo, price: 12500 };
  expect(matchingPhotos([item], [other])).toEqual([{ ...item, photo }]);
  for (const patch of [
    { photo },
    { photo: "data:image/jpeg;base64,AA==" },
    { code: "A2" },
    { url: "" },
    { name: "Quạt 2" },
  ])
    expect(matchingPhotos([{ ...item, ...patch }], [other])).toEqual([]);
});
