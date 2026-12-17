import { test, expect } from "vitest";
import { editPrompt, researchPrompt, hasLink, styles } from "./assist";
import { compose } from "./content";
import { briefing } from "./briefing";
import { seed } from "./seed";
test("Không đính kèm URL, ảnh hoặc mã sản phẩm vào yêu cầu", () => {
  const p = {
    ...seed().products[0],
    url: "https://example.org/private",
    photo: "secret-image",
  };
  const d = compose(p, "Bài Facebook", "", "");
  for (const text of [
    editPrompt(d, "Bản sửa", styles[0]),
    researchPrompt(briefing([p], true, 0), true),
  ]) {
    expect(text).not.toContain(p.url);
    expect(text).not.toContain(p.code);
    expect(text).not.toContain(p.photo);
  }
});
test("Phát hiện liên kết trong bản sửa", () => {
  expect(hasLink("Xem WWW.example.org")).toBe(true);
  expect(hasLink("HTTPS://example.org")).toBe(true);
  expect(hasLink("Giá 123.000 đ")).toBe(false);
});
