import { due, today, type Customer } from "./business";
import { resolveInterest } from "./consulting";
import { consultation } from "./distribution";
import type { Data, Draft, Product } from "./model";
import { money } from "./services";

export function articleRef({ id, updated, code, format }: Draft) {
  return { id, updated, code, format };
}
export function linkedCustomers(
  customers: Customer[],
  draft: Draft,
  day = today(Date.now()),
) {
  return customers
    .filter(
      (c) =>
        c.phase !== "Ngừng chăm sóc" &&
        c.notes.some(
          (n) =>
            n.article?.id === draft.id &&
            n.article.updated === draft.updated &&
            n.article.code === draft.code &&
            n.article.format === draft.format,
        ),
    )
    .sort((a, b) => (a.follow || "z").localeCompare(b.follow || "z"))
    .map((customer) => ({ customer, due: due(customer, day) }));
}
export function resumeArticle(data: Data, c?: Customer) {
  if (!c || c.phase === "Ngừng chăm sóc") return;
  const ref = c.notes.find((n) => n.article)?.article;
  if (!ref) return;
  const source = consultation(data, ref.id);
  if (
    !source ||
    source.draft.updated !== ref.updated ||
    source.product.code !== ref.code ||
    source.draft.format !== ref.format ||
    resolveInterest(data.products, c.interest) !== source.product
  )
    return;
  return source;
}
export function careSuggestion(c: Customer, products: Product[]) {
  if (c.phase === "Ngừng chăm sóc") return;
  const p = resolveInterest(products, c.interest);
  if (!p) return;
  if (c.phase === "Đã mua")
    return {
      text:
        "Bạn sử dụng " +
        p.name +
        " có thuận tiện không? Mình có thể hỗ trợ thêm về cách dùng nhé.",
    };
  const b = c.budget;
  if (b && (b.strict ? p.price >= b.limit : p.price > b.limit))
    return {
      text:
        "Giá hiện tại của " +
        p.name +
        " vượt ngân sách bạn đã chọn. Bạn muốn mình tìm mẫu khác trong mức giá đó không?",
    };
  const sample = p.origin === "Mẫu" || p.research?.sample;
  return {
    text:
      "Bạn còn quan tâm đến " +
      p.name +
      " không? Giá tham khảo hiện tại là " +
      money(p) +
      ". Bạn muốn mình giúp so sánh thêm lựa chọn nào không?",
    product: sample ? undefined : p,
  };
}
