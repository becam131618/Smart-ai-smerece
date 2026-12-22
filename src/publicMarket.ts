import { SourceReadError, responseFailure } from "./sourceFailure";
import { checkPins, type PricePin } from "./pricePins";
import type { LocalPages } from "./localPages";
import { identify } from "./scout";
import { platforms } from "./platforms";
import type { Offer } from "./discovery";
import { readArchive } from "./webarchive";
import { listingAddress, scanMarketHtml } from "./shopeePage";

export type PublicMarket = "Shopee" | "Lazada";
export type PublicBatch = {
  live?: boolean;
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
  address?: string,
): Promise<PublicBatch> {
  const target =
    address === undefined ? undefined : listingAddress(market, address);
  if (address !== undefined && (!target || target.short))
    throw new SourceReadError(
      "mismatch",
      "Cần đường dẫn sản phẩm đầy đủ đúng sàn.",
    );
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
    if (!target && !keyword.trim())
      throw Error("Nhập từ khóa để tìm trên sàn.");
    const url = target?.url ?? searchAddress(market, keyword);
    try {
      const response = await fetch(url, {
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok)
        throw new SourceReadError(responseFailure(response.status));
      if (Number(response.headers.get("content-length")) > 6000000)
        throw new SourceReadError("large");
      const body = await response.blob();
      if (body.size > 6000000) throw new SourceReadError("large");
      page = { url, html: await body.text() };
    } catch (e) {
      if (e instanceof SourceReadError) throw e;
      if (e instanceof Error && e.name === "TimeoutError")
        throw new SourceReadError("timeout");
      throw new SourceReadError(
        globalThis.navigator?.onLine === false ? "offline" : "network",
      );
    }
  }
  const result = scanMarketHtml(page, market);
  if (target) {
    const code = identify(target.url).code;
    if (
      !result.rows.some((row) => row.p.code === code) &&
      !result.unavailable.includes(code)
    )
      throw new SourceReadError(
        "mismatch",
        "Không có sản phẩm khớp mã. Kiểm tra liên kết và phân loại trên sàn.",
      );
    result.rows = result.rows.filter((row) => row.p.code === code);
    result.unavailable = result.unavailable.filter((id) => id === code);
  }
  return {
    ...result,
    live: !file && pasted === undefined,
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
  | {
      market: PublicMarket;
      keyword: string;
      file?: File;
      pasted?: string;
      address?: string;
    }
  | {
      market: "both";
      keyword: string;
      pins?: PricePin[];
      localPages?: LocalPages;
      files?: Record<PublicMarket, File>;
    };

export async function readTrial(request: TrialRequest) {
  if (request.market === "both" && request.pins)
    return checkPins(request.pins, (market, url) =>
      publicBatch(market, "", undefined, undefined, url),
    );
  if (request.market === "both" && request.localPages)
    return (await import("./localPages")).readLocalPages(request.localPages);
  const markets: PublicMarket[] =
    request.market === "both" ? ["Shopee", "Lazada"] : [request.market];
  const results = await Promise.allSettled(
    markets.map((market) =>
      publicBatch(
        market,
        request.keyword,
        request.market === "both" ? request.files?.[market] : request.file,
        request.market === "both" ? undefined : request.pasted,
        request.market === "both" ? undefined : request.address,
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
