import { current } from "./content";
import { auditLink } from "./linkAudit";
import { identify } from "./marketIdentity";
import type { Data } from "./model";
import type { Offer } from "./discovery";

export function unavailableStatus(value: unknown) {
  if (typeof value !== "string") return false;
  return /^(?:https?:\/\/schema\.org\/)?(?:OutOfStock|SoldOut|Discontinued)$/.test(
    value.trim(),
  );
}

export function publicAlerts(
  data: Data,
  offers: Offer[],
  unavailable: string[],
  at: number,
) {
  const missing = new Set(unavailable);
  const found = new Map(offers.map((row) => [identify(row.p.url).key, row.p]));
  return data.products
    .flatMap((p) => {
      if (!p.url || p.origin === "Mẫu" || p.research?.sample) return [];
      const id = identify(p.url);
      if (!id.code || !["Shopee", "Lazada"].includes(id.market)) return [];
      const source = found.get(id.key);
      const soldOut = missing.has(id.code);
      if (!source && !soldOut) return [];
      const link = auditLink(p, at);
      const price =
        source && source.price !== p.price ? source.price : undefined;
      const drafts = data.drafts.filter((d) => d.code === p.code);
      const posts = data.posts.filter(
        (post) => post.source.code === p.code && post.completed == null,
      );
      const stale = drafts.filter((d) => !current(d, p)).length;
      const warning =
        link.status === "blocked" || link.status === "manual"
          ? link.message
          : "";
      if (!soldOut && !price && !warning && !stale) return [];
      const approved =
        drafts.filter((d) => d.approved).length +
        posts.filter((post) => post.approved).length;
      return [{ p, price, soldOut, warning, stale, drafts, posts, approved }];
    })
    .sort(
      (a, b) =>
        b.approved - a.approved ||
        b.posts.length - a.posts.length ||
        b.drafts.length - a.drafts.length ||
        Number(b.soldOut) - Number(a.soldOut),
    );
}

export function reviewPublicAlert(
  data: Data,
  code: string,
  offers: Offer[],
  unavailable: string[],
  now: number,
  confirmedPrice?: number,
) {
  const row = publicAlerts(data, offers, unavailable, now).find(
    (x) => x.p.code === code,
  );
  if (!row) throw Error("Cần đọc lại nguồn để đối chiếu.");
  if (
    confirmedPrice !== undefined &&
    (row.soldOut ||
      row.price !== confirmedPrice ||
      !Number.isSafeInteger(confirmedPrice) ||
      confirmedPrice <= 0)
  )
    throw Error("Giá không khớp nguồn vừa đọc.");
  return {
    products: data.products.map((p) =>
      p === row.p && confirmedPrice !== undefined
        ? { ...p, price: confirmedPrice }
        : p,
    ),
    drafts: data.drafts.map((d) =>
      d.code === code && d.approved
        ? { ...d, approved: false, updated: now }
        : d,
    ),
    posts: data.posts.map((post) =>
      post.source.code === code && post.completed == null && post.approved
        ? { ...post, approved: false }
        : post,
    ),
  };
}
