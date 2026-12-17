import { test, expect } from "vitest";
import { catalogURL } from "./sheets";
import { parseCatalog } from "./catalog";
const base = "https://docs.google.com/spreadsheets/d/";
test("Giữ trang tính đang chọn và bỏ tham số chia sẻ", () => {
  expect(catalogURL(base + "abc/edit?usp=sharing#gid=42")).toBe(
    base + "abc/gviz/tq?tqx=out:csv&headers=1&gid=42",
  );
  expect(catalogURL(base + "e/abc/pubhtml?gid=0")).toBe(
    base + "e/abc/pub?output=csv&single=true&gid=0",
  );
  expect(() => catalogURL(base + "abc/edit#gid=x")).toThrow();
  const other = "https://example.org/spreadsheets/d/abc/edit";
  expect(catalogURL(other)).toBe(other);
});
test("Dán ô có cột liên kết cuối để trống", () => {
  expect(
    parseCatalog(
      "Mã sản phẩm\tTên sản phẩm\tGiá bán\tHoa hồng\tLink sản phẩm\nT01\tQuạt mini\t150.000\t8,5%\t\n",
    ).items[0],
  ).toMatchObject({ price: 150000, feedCommission: 8.5 });
});
