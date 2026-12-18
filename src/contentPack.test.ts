import { test, expect } from "vitest";
import { contentPack, packState } from "./contentPack";
import { seed } from "./seed";
import { schema, formats } from "./model";
import { compose } from "./content";
const p = {
  ...seed().products[0],
  affiliate: { url: "https://example.org/ref", network: "Test", rate: 5 },
};
const batch = contentPack(p, "Chi tiết thử", "sinh viên");
const approved = batch.map((d) => ({ ...d, approved: true }));
test("Một bộ có đủ định dạng, chưa duyệt, tách biệt với thư viện cũ", () => {
  const old = compose(p, formats[0], "", "");
  const other = contentPack(p, "", "");
  const { drafts } = schema.parse({
    ...seed(),
    drafts: [old, ...other, ...batch],
  });
  const state = packState(batch[0], drafts, p);
  expect(state.items.map((d) => d.format)).toEqual([...formats]);
  expect(state.approved).toEqual([]);
  expect(state.text).toBeUndefined();
  expect(drafts[0].packId).toBeUndefined();
  expect(batch.every((d) => d.body.includes("Chi tiết thử"))).toBe(true);
});
test("Chặn URL từ dữ liệu nhập, mục thiếu, giá và liên kết cũ", () => {
  expect(() => contentPack(p, "https://example.org", "")).toThrow();
  for (const product of [
    undefined,
    { ...p, price: 1 },
    { ...p, affiliate: undefined },
  ])
    expect(packState(approved[0], approved, product).text).toBeUndefined();
  expect(packState(approved[0], approved.slice(1), p).text).toBeUndefined();
});
test("Xuất đúng thứ tự sau khi duyệt, giữ công khai hoa hồng riêng cho nội dung bán hàng", () => {
  const { text } = packState(approved[3], [...approved].reverse(), p);
  expect(text?.match(/có thể nhận hoa hồng/g)).toHaveLength(5);
  expect(text?.split("Câu lệnh tạo ảnh")[1]).not.toContain("https://");
});
