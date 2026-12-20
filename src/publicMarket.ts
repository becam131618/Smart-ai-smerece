import { platforms } from "./platforms";
import type { Offer } from "./discovery";
import { readArchive } from "./webarchive";
import { scanMarketHtml } from "./shopeePage";

export type PublicMarket = "Shopee" | "Lazada";
export type PublicBatch = {
  market: PublicMarket;
  rows: Offer[];
  invalid: number;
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
): Promise<PublicBatch> {
  let page;
  if (file) page = await readArchive(file);
  else {
    if (!keyword.trim()) throw Error("Nhập từ khóa để tìm trên sàn.");
    const url = searchAddress(market, keyword);
    try {
      const response = await fetch(url, {
        credentials: "omit",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(12000),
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
      (file ? "Bản lưu trên thiết bị" : "Tìm công khai"),
  };
}
