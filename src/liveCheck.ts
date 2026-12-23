import { normalize, type Product } from "./model";
import { publicBatch, type PublicMarket } from "./publicMarket";
import { failureHelp, failureKind } from "./sourceFailure";
import { money } from "./services";
import { listingAddress } from "./shopeePage";

export const probeTerm = "tai nghe";
export const probeMarkets = ["Shopee", "Lazada"] as const;

export type ProbeResult = {
  market: PublicMarket;
  product?: Product;
  summary: string;
  detail?: string;
};

function failure(e: unknown) {
  const kind = failureKind(e);
  return kind === "network"
    ? "Trình duyệt không đọc được phản hồi. Chưa rõ do mạng, chuyển hướng hay quyền đọc."
    : failureHelp(kind).title;
}

// The probe never reads the local catalog, writes price history or uses API credentials.
export async function probeMarket(
  market: PublicMarket,
  read = publicBatch,
): Promise<ProbeResult> {
  let rows;
  try {
    const batch = await read(market, probeTerm);
    if (!batch.live || batch.market !== market)
      return { market, summary: "Thiếu phản hồi trực tiếp từ sàn." };
    rows = batch.rows;
  } catch (e) {
    return { market, summary: "Tìm kiếm · " + failure(e) };
  }
  const product = rows.find(
    ({ p }) =>
      normalize(p.name).includes(probeTerm) &&
      p.photo?.startsWith("https://") &&
      listingAddress(market, p.url)?.short === false,
  )?.p;
  if (!product)
    return {
      market,
      summary: "Không có tai nghe đủ tên, ảnh, giá và liên kết để đối chiếu.",
    };
  const result = { market, product, summary: "Đọc được trang tìm kiếm" };
  try {
    const page = await read(market, "", undefined, undefined, product.url);
    if (!page.live || page.market !== market)
      return { ...result, detail: "Chưa đọc được trang gốc." };
    if (page.unavailable.includes(product.code))
      return { ...result, detail: "Trang gốc báo hết hàng hoặc ngừng bán." };
    const match = page.rows.find(({ p }) => p.code === product.code)?.p;
    if (!match) return { ...result, detail: "Chưa khớp mã sản phẩm." };
    return {
      ...result,
      detail:
        match.price === product.price
          ? "Khớp mã và giá trên hai trang."
          : "Khớp mã, giá trang gốc khác · " + money(match),
    };
  } catch (e) {
    return { ...result, detail: "Trang gốc · " + failure(e) };
  }
}
