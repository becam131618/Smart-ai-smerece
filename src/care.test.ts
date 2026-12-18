import { test, expect } from "vitest";
import { seed } from "./seed";
import { compose } from "./content";
import { saveConsultation } from "./consulting";
import {
  articleRef,
  linkedCustomers,
  resumeArticle,
  careSuggestion,
} from "./care";
import { schema } from "./model";
const data = seed();
const p = data.products[0];
const draft = { ...compose(p, "Quảng cáo", "", ""), approved: true };
data.drafts = [draft];
const values = {
  interest: p.code,
  follow: "2025-01-01",
  name: "Khách thử",
  note: "",
  need: "",
  article: articleRef(draft),
};
const [c] = saveConsultation([], "", values);
test("Khôi phục bài đúng phiên bản, không đếm trùng hồ sơ", () => {
  const customers = saveConsultation([c], c.id, values);
  const restored = schema.parse({ ...data, customers });
  expect(resumeArticle(restored, restored.customers[0])?.draft).toEqual(draft);
  expect(linkedCustomers(customers, draft, "2025-01-02")).toEqual([
    { customer: customers[0], due: true },
  ]);
  expect(resumeArticle(data, { ...c, interest: "SP002" })).toBeUndefined();
  expect(
    resumeArticle(
      { ...data, drafts: [{ ...draft, updated: draft.updated + 1 }] },
      c,
    ),
  ).toBeUndefined();
  expect(resumeArticle({ ...data, drafts: [] }, c)).toBeUndefined();
});
test("Tôn trọng trạng thái chăm sóc và hồ sơ cũ", () => {
  const stopped = { ...c, phase: "Ngừng chăm sóc" as const };
  expect(linkedCustomers([stopped], draft)).toEqual([]);
  expect(careSuggestion(stopped, [p])).toBeUndefined();
  expect(
    resumeArticle(data, { ...c, notes: [{ time: "x", body: "cũ" }] }),
  ).toBeUndefined();
  expect(careSuggestion({ ...c, phase: "Đã mua" }, [p])?.text).toContain(
    "hỗ trợ",
  );
});
test("Gợi ý mua đúng sản phẩm và giới hạn ngân sách, loại hàng mẫu", () => {
  const product = {
    ...p,
    origin: "Danh mục" as const,
    url: "https://example.org/item",
  };
  expect(careSuggestion(c, [product])?.product).toEqual(product);
  expect(careSuggestion(c, [p])?.product).toBeUndefined();
  expect(
    careSuggestion({ ...c, budget: { strict: true, limit: p.price } }, [
      product,
    ])?.product,
  ).toBeUndefined();
});
