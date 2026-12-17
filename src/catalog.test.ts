import { expect, test } from "vitest";
import { parseCatalog, snapshot, compare } from "./catalog";
import { rank } from "./scout";
const csv =
  '\uFEFFMã sản phẩm;Tên sản phẩm;Giá bán;Hoa hồng;Link sản phẩm\r\nabc;"Tai nghe; màu đỏ";250.000 ₫;8,5%;https://example.org/a';
test("Đọc tệp Việt hóa, lọc hoa hồng không cần điểm", () => {
  const { items } = parseCatalog(csv);
  expect(items[0]).toMatchObject({
    code: "ABC",
    price: 250000,
    feedCommission: 8.5,
    name: "Tai nghe; màu đỏ",
  });
  expect(rank(items, [], "", 0, 9)).toHaveLength(0);
  expect(rank(items, [], "", 0, 8)).toHaveLength(1);
});
test("Phân biệt lần đầu, giá đổi, hoa hồng đổi và sản phẩm mới", () => {
  const { items } = parseCatalog(csv);
  const old = snapshot(items);
  expect(compare(items)).toEqual([]);
  expect(compare(items, old)).toEqual([]);
  const changes = compare(
    [
      { ...items[0], price: 200000, feedCommission: 10 },
      { ...items[0], code: "NEW" },
    ],
    old,
  );
  expect(changes[0].changes).toHaveLength(2);
  expect(changes[1].changes).toEqual(["Mới xuất hiện"]);
  expect(old.rows[0].price).toBe(250000);
});
test("Loại giá âm, mã lặp và liên kết nguy hiểm", () => {
  const data = parseCatalog(
    "sku,name,price,link\na,Đèn,10,\na,Đèn,12,\nb,Quạt,-5,\nc,Loa,100,javascript:alert(1)",
  );
  expect(data.invalid).toBe(3);
  expect(data.items).toHaveLength(1);
});
test("Không tạo mốc từ tệp rỗng hay sai định dạng", () => {
  for (const s of ["[]", "<html>bad</html>", csv.replace("8,5%", "200%")])
    expect(() => parseCatalog(s)).toThrow();
});
