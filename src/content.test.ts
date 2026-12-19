import { test, expect } from "vitest";
import { compose, current, renderDraft } from "./content";
import { formats, schema } from "./model";
import { seed } from "./seed";
const p = {
  ...seed().products[0],
  url: "https://example.org/original",
  affiliate: { url: "https://example.org/promo", network: "Test", rate: 10 },
};
test("Bài bán hàng dùng đúng liên kết tiếp thị và công khai hoa hồng", () => {
  for (const format of formats.slice(0, 4)) {
    const d = compose(p, format, "Đặc điểm thử", "sinh viên");
    expect(d.approved).toBe(false);
    const text = renderDraft(d);
    expect(text).toContain(p.affiliate.url);
    expect(text).toContain("hoa hồng");
    expect(text).not.toContain(p.url);
    expect(text).toContain("Đặc điểm thử");
    expect(text).toContain("sinh viên");
  }
});
test("Câu lệnh hình ảnh và video không mang URL", () => {
  for (const format of formats.filter((f) => f.startsWith("Câu lệnh")))
    expect(renderDraft(compose(p, format, "", ""))).not.toContain("https:");
});
test("Giá, sản phẩm và liên kết phải còn khớp", () => {
  const d = compose(p, formats[0], "", "");
  expect(current(d, p)).toBe(true);
  expect(current(d, { ...p, price: 1 })).toBe(false);
  expect(current(d, { ...p, affiliate: undefined })).toBe(false);
  expect(current(d, undefined)).toBe(false);
});
test("Khôi phục tệp cũ và bản nháp mới", () => {
  const data = seed();
  expect(schema.parse({ ...data, drafts: undefined }).drafts).toEqual([]);
  data.drafts.push(compose(data.products[0], formats[0], "", ""));
  expect(schema.parse(JSON.parse(JSON.stringify(data)))).toEqual(data);
  expect(renderDraft(data.drafts[0])).toContain("Nhắn mình");
});
test("Hết hạn Shopee làm mất hiệu lực bản nháp và trả về liên kết gốc", () => {
  const draft = compose(p, formats[0], "", "");
  const ended = {
    ...p,
    shopeeInfo: { checked: 1, ends: 2, source: "Tệp Shopee" as const },
  };
  expect(current(draft, ended)).toBe(false);
  const fresh = compose(ended, formats[0], "", "");
  expect(fresh.link).toBe(p.url);
  expect(fresh.affiliate).toBe(false);
  expect(renderDraft(fresh)).not.toContain(p.affiliate.url);
  expect(
    renderDraft(
      compose({ ...ended, url: p.affiliate.url }, formats[0], "", ""),
    ),
  ).not.toContain(p.affiliate.url);
});
