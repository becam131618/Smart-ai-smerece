import { formats, type Draft, type Product } from "./model";
import { compose, current, renderDraft } from "./content";
import { hasLink } from "./assist";

export function contentPack(p: Product, feature: string, audience: string) {
  const drafts = formats.map((format) => compose(p, format, feature, audience));
  if (drafts.some((d) => hasLink(d.body)))
    throw Error(
      "Bỏ liên kết trong nội dung. Liên kết mua hàng được lấy từ kho.",
    );
  return drafts.map((d) => ({ ...d, packId: drafts[0].id }));
}

export function packState(selected: Draft, drafts: Draft[], product?: Product) {
  const items = drafts
    .filter(
      (d) =>
        selected.packId &&
        d.packId === selected.packId &&
        d.code === selected.code,
    )
    .sort((a, b) => formats.indexOf(a.format) - formats.indexOf(b.format));
  const approved = items.filter(
    (d) => d.approved && current(d, product) && !hasLink(d.body),
  );
  const complete =
    items.length === formats.length &&
    formats.every((format, i) => approved[i]?.format === format);
  const text = complete
    ? approved
        .map(
          (d) =>
            d.format +
            " · " +
            d.name +
            " (" +
            d.code +
            ")\n\n" +
            renderDraft(d),
        )
        .join("\n\n────────────────\n\n")
    : undefined;
  return { items, approved, text };
}
