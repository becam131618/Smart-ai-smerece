import { compose } from "./content";
import type { Data, Product, Props } from "./model";
import { duplicate } from "./scout";

export const offerFormats = ["Bài Facebook", "Kịch bản TikTok"] as const;
export type OfferFormat = (typeof offerFormats)[number];
export type Prepare = (p: Product, format: OfferFormat) => void;

export function prepareOffer(data: Data, p: Product, format: OfferFormat) {
  if (duplicate(p, data.products))
    throw Error("Mã hoặc liên kết sản phẩm đã tồn tại.");
  const draft = compose(p, format, "", "");
  if (/https?:\/\//i.test(draft.body))
    throw Error(
      "Tên sản phẩm chứa liên kết. Hãy kiểm tra nguồn trước khi soạn bài.",
    );
  return { products: [p, ...data.products], drafts: [draft, ...data.drafts] };
}

export function draftAction(
  { data, save }: Props,
  open: (id: string) => void,
): Prepare {
  return (p, format) => {
    let patch;
    try {
      patch = prepareOffer(data, p, format);
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Không tạo được bản nháp.",
      );
      return;
    }
    save(patch);
    open(patch.drafts[0].id);
  };
}
