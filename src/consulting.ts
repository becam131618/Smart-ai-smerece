import { budgetLabel, customer, type Budget, type Customer } from "./business";
import { normalize, type Product } from "./model";
import { advise, adviseFromArticle, readBudget, simulation } from "./services";

export type Session = { focus?: Product; need: string; budget?: Budget };
export const interestOf = (p: Product) => p.code + " · " + p.name;
export function resolveInterest(products: Product[], interest: string) {
  return products.find(
    (p) =>
      p.code === interest.trim().toUpperCase() || interestOf(p) === interest,
  );
}
export function resume(
  products: Product[],
  profile?: Customer,
  article?: Product,
): Session {
  return {
    focus: article ?? resolveInterest(products, profile?.interest ?? ""),
    need: profile?.need ?? "",
    budget: profile?.budget,
  };
}

function extractNeed(query: string, products: Product[]) {
  const match = query.match(
    /(?:^|\s)(?:dùng để|dung de|nhu cầu(?: là)?|nhu cau(?: la)?|để|de)\s*:?\s+([^,.!?;\n]+)/iu,
  );
  if (!match) return;
  const phrase = match[1]
    .split(
      /\s+(?:ngân sách|ngan sach|dưới|duoi|tối đa|toi da|không quá|khong qua|tầm)\s+/iu,
    )[0]
    .trim();
  // Ignore "để" inside a product name such as "Quạt để bàn".
  if (
    products.some((p) => {
      const name = normalize(p.name);
      return (
        name.includes(" de ") &&
        normalize(query).includes(name) &&
        normalize(match[0]).startsWith(name.slice(name.indexOf(" de ") + 1))
      );
    })
  )
    return;
  if (!phrase || phrase.length > 100 || /@|https?:|\d{5}/i.test(phrase)) return;
  const start = match.index ?? 0;
  const end = start + match[0].length - match[1].length + phrase.length;
  return { phrase, search: query.slice(0, start) + " " + query.slice(end) };
}

export function consult(
  query: string,
  products: Product[],
  session: Session,
  article?: Product,
) {
  const purpose = extractNeed(query, products);
  const search = purpose?.search ?? query;
  const parsed = readBudget(search);
  const budget = parsed?.value ?? session.budget;
  const need = purpose?.phrase ?? session.need;
  const focus = session.focus;
  const previous = focus ? [focus] : [];
  const text = normalize(search);
  const explicit = products.find((p) =>
    text.split(" ").includes(normalize(p.code)),
  );
  const fits = (p: Product) =>
    !budget ||
    (budget.strict ? p.price < budget.limit : p.price <= budget.limit);
  const reference = article ?? focus;
  const compatible = (p: Product) =>
    !reference ||
    (p.origin === "Mẫu" || !!p.research?.sample) ===
      (reference.origin === "Mẫu" || !!reference.research?.sample);
  const pool = products.filter(
    (p) => compatible(p) || (!article && explicit === p),
  );
  const response =
    reference && (!explicit || compatible(explicit))
      ? adviseFromArticle(search, pool, reference, previous)
      : advise(search, pool, previous);
  let { matches, reply } = response;
  if (budget && matches.some((p) => !fits(p))) {
    matches = matches.filter(fits);
    reply = matches.length
      ? "Các mẫu còn trong ngân sách của bạn."
      : "Mẫu này vượt ngân sách đã ghi nhớ. Bạn muốn đổi ngân sách hay xem mẫu rẻ hơn?";
  }
  const subject = parsed?.subject ?? search;
  const candidates = simulation.recommend(subject, pool);
  const mentioned =
    explicit && pool.includes(explicit)
      ? explicit
      : candidates.length === 1 &&
          normalize(subject).includes(
            normalize(candidates[0].name).split(" ").slice(0, 2).join(" "),
          )
        ? candidates[0]
        : undefined;
  const next: Session = {
    budget,
    need,
    focus: matches.length === 1 ? matches[0] : (mentioned ?? focus),
  };
  return { next, reply, matches };
}

type Summary = Pick<
  Customer,
  "name" | "need" | "interest" | "budget" | "follow"
> & { note: string; article?: Customer["notes"][number]["article"] };
export function saveConsultation(
  customers: Customer[],
  id: string,
  values: Summary,
  at = Date.now(),
) {
  const prior = customers.find((c) => c.id === id);
  if (id && !prior) throw Error("Hồ sơ không còn tồn tại.");
  if (prior?.phase === "Ngừng chăm sóc")
    throw Error("Khách đã ngừng chăm sóc.");
  const body = [
    "Tư vấn mô phỏng",
    values.article &&
      "Từ " + values.article.format + " · " + values.article.code,
    values.interest.trim(),
    values.need.trim(),
    values.budget && budgetLabel(values.budget),
    values.note.trim(),
  ]
    .filter(Boolean)
    .join(" · ");
  const next = customer.parse({
    ...prior,
    id: prior?.id ?? crypto.getRandomValues(new Uint32Array(4)).join("-"),
    name: prior?.name ?? values.name,
    need: values.need.trim(),
    interest: values.interest.trim(),
    budget: values.budget,
    contact: prior?.contact ?? "",
    phase: prior?.phase === "Đã mua" ? prior.phase : "Đang tư vấn",
    follow: values.follow,
    notes: [
      {
        time: new Date(at).toLocaleString("vi-VN"),
        body,
        article: values.article,
      },
      ...(prior?.notes ?? []),
    ],
  });
  return [next, ...customers.filter((c) => c.id !== next.id)];
}
