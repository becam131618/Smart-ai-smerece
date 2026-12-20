import { identify } from "./scout";
import { platforms } from "./platforms";
import type { Offer } from "./discovery";
import { readArchive } from "./webarchive";
import { scanMarketHtml } from "./shopeePage";

export type PublicMarket = "Shopee" | "Lazada";
export type PublicBatch = {
  market: PublicMarket;
  rows: Offer[];
  unavailable: string[];
  invalid: number;
  diagnostic: string;
  source: string;
};

export function searchAddress(market: PublicMarket, keyword: string) {
  return (
    platforms.find((p) => p.name === market)!.search +
    encodeURIComponent(keyword.trim())
  );
}
export async function publicBatch(
  market: PublicMarket,
  keyword: string,
  file?: File,
  pasted?: string,
): Promise<PublicBatch> {
  let page;
  if (pasted !== undefined) {
    if (!pasted.trim())
      throw Error(
        "Bản sao chỉ có văn bản hoặc đường dẫn. Chọn cả ảnh, tên và giá trên trang công khai hoặc dùng bản lưu Safari.",
      );
    if (new Blob([pasted]).size > 2000000)
      throw Error("Nội dung dán vượt 2 MB. Hãy sao chép ít sản phẩm hơn.");
    page = { html: pasted, pasted: true };
  } else if (file) page = await readArchive(file);
  else {
    if (!keyword.trim()) throw Error("Nhập từ khóa để tìm trên sàn.");
    const url = searchAddress(market, keyword);
    try {
      const response = await fetch(url, {
        credentials: "omit",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(9000),
      });
      if (
        !response.ok ||
        Number(response.headers.get("content-length")) > 6000000
      )
        throw Error();
      const body = await response.blob();
      if (body.size > 6000000) throw Error();
      page = { url, html: await body.text() };
    } catch {
      throw Error(
        "Không đọc được trang trực tiếp. Hãy mở trang trên Safari và chọn bản lưu bên dưới.",
      );
    }
  }
  const result = scanMarketHtml(page, market);
  return {
    ...result,
    market,
    source:
      "Trang " +
      market +
      " · " +
      (pasted !== undefined
        ? "Nội dung đã dán"
        : file
          ? "Bản lưu trên thiết bị"
          : "Tìm công khai"),
  };
}

export type TrialRequest =
  | { market: PublicMarket; keyword: string; file?: File; pasted?: string }
  | { market: "both"; keyword: string; files?: Record<PublicMarket, File> };

export async function readTrial(request: TrialRequest) {
  const markets: PublicMarket[] =
    request.market === "both" ? ["Shopee", "Lazada"] : [request.market];
  const results = await Promise.allSettled(
    markets.map((market) =>
      publicBatch(
        market,
        request.keyword,
        request.market === "both" ? request.files?.[market] : request.file,
        request.market === "both" ? undefined : request.pasted,
      ),
    ),
  );
  const batches: PublicBatch[] = [];
  const warnings: string[] = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") batches.push(result.value);
    else
      warnings.push(
        markets[index] +
          " · " +
          (result.reason instanceof Error
            ? result.reason.message
            : "Không đọc được trang."),
      );
  });
  if (!batches.length) throw Error(warnings.join(" "));
  return { batches, warnings };
}

export function pricePicks<T extends Offer>(items: T[]) {
  const picks = new Map<string, T>();
  for (const item of items) {
    const market = identify(item.p.url).market;
    if (market !== "Shopee" && market !== "Lazada") continue;
    const current = picks.get(market);
    if (!current || item.p.price < current.p.price) picks.set(market, item);
  }
  return [...picks.values()];
}
