import { review } from "./affiliate";
import { compose } from "./content";
import { purchase, type Product, type Data } from "./model";
import { productCode, validLink } from "./shopee";
import type { OfferFormat } from "./offerDraft";

export function eligibleShopee(p: Product) {
  return (
    p.origin !== "Mẫu" &&
    !p.research?.sample &&
    !!p.url &&
    !!productCode(new URL(p.url))
  );
}
export function verifyOffer(
  stock: Product[],
  p: Product,
  url: string,
  rate: string,
  now: number,
) {
  if (!eligibleShopee(p))
    throw Error("Cần đường dẫn đầy đủ của sản phẩm Shopee.");
  if (purchase(p, now).expired)
    throw Error("Ưu đãi đã hết hạn. Cập nhật nguồn trước khi gắn liên kết.");
  const code = productCode(new URL(p.url))!;
  const link = validLink(url.trim(), code, p.url);
  if (!link)
    throw Error(
      "Kiểm tra liên kết tiếp thị Shopee. Không dùng liên kết gốc hoặc mã sản phẩm khác.",
    );
  const result = review(
    [{ code: p.code, network: "Shopee", url: link, rate }],
    stock,
    now,
  )[0];
  if (!result.product) throw Error(result.error);
  return result.product;
}
export function firstOffer(
  data: Data,
  code: string,
  format: OfferFormat,
  verified:
    | { url: string; rate: string; stage: string; confirmed: boolean }
    | undefined,
  now: number,
) {
  const old = data.products.find((p) => p.code === code);
  if (!old || !eligibleShopee(old))
    throw Error("Chọn sản phẩm Shopee trong kho.");
  if (verified && (verified.stage !== "Đã được duyệt" || !verified.confirmed))
    throw Error("Kiểm tra hồ sơ và xác nhận liên kết trên Shopee.");
  if (!verified && purchase(old, now).affiliate)
    throw Error(
      "Sản phẩm đã có liên kết tiếp thị. Hãy đối chiếu trước khi soạn.",
    );
  const next = verified
    ? verifyOffer(data.products, old, verified.url, verified.rate, now)
    : old;
  const draft = compose(next, format, "", "");
  if (/https?:\/\//i.test(draft.body))
    throw Error("Kiểm tra tên sản phẩm có chứa đường dẫn.");
  return {
    products: data.products.map((p) => (p === old ? next : p)),
    drafts: [draft, ...data.drafts],
  };
}
