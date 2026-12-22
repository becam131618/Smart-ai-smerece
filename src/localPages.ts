import type { PublicBatch, PublicMarket } from "./publicMarket";
import { scanMarketHtml, WrongMarketPage } from "./shopeePage";
import { readArchive } from "./webarchive";

export type LocalPages = { markets: PublicMarket[]; input: File[] | string };

// Do not choose a price by file order. A sold-out notice overrides a visible card.
export function combinePages(pages: PublicBatch[], warnings: string[] = []) {
  const batches: PublicBatch[] = [];
  for (const market of ["Shopee", "Lazada"] as const) {
    const group = pages.filter((page) => page.market === market);
    if (!group.length) continue;
    const unavailable = new Set(group.flatMap((page) => page.unavailable));
    const byCode = new Map<string, PublicBatch["rows"][number]>();
    const conflicts = new Set<string>();
    let repeats = 0;
    for (const page of group) {
      for (const row of page.rows) {
        const code = row.p.code;
        if (unavailable.has(code)) continue;
        const old = byCode.get(code);
        if (!old) byCode.set(code, row);
        else if (old.p.price !== row.p.price) conflicts.add(code);
        else {
          repeats++;
          // Một bản lưu không được kéo dài hạn giá của bản khác.
          const a = old.publicTerms,
            b = row.publicTerms;
          if (a || b)
            byCode.set(code, {
              ...old,
              publicTerms: {
                inStock: !!a?.inStock && !!b?.inStock,
                validUntil:
                  a?.validUntil == null
                    ? b?.validUntil
                    : Math.min(a.validUntil, b?.validUntil ?? Infinity),
              },
            });
        }
      }
    }
    for (const code of conflicts) byCode.delete(code);
    if (conflicts.size)
      warnings.push(
        market +
          " · Bỏ " +
          conflicts.size +
          " mã có giá khác nhau giữa các trang. Kiểm tra lại phân loại và giá.",
      );
    if (repeats) warnings.push(market + " · Đã gộp " + repeats + " mục trùng.");
    batches.push({
      ...group[0],
      rows: [...byCode.values()],
      unavailable: [...unavailable],
      invalid: 0,
      source:
        group.length === 1
          ? group[0].source
          : market + " · " + group.length + " bản lưu trên thiết bị",
    });
  }
  if (!batches.length)
    throw Error(warnings.join(" ") || "Không đọc được sản phẩm.");
  return { batches, warnings };
}

export async function readLocalPages({ markets, input }: LocalPages) {
  const pages: PublicBatch[] = [];
  const warnings: string[] = [];
  if (typeof input === "string") {
    if (!input.trim())
      throw Error(
        "Bản sao thiếu ảnh và giá. Hãy chọn cả thẻ sản phẩm hoặc dùng bản lưu Safari.",
      );
    if (new Blob([input]).size > 2000000)
      throw Error("Nội dung dán vượt 2 MB.");
  } else if (
    !input.length ||
    input.length > 5 ||
    input.reduce((n, f) => n + f.size, 0) > 30000000
  )
    throw Error("Chọn 1–5 trang, tổng tối đa 30 MB.");
  // Decode one archive at a time to limit peak memory on phones.
  for (const [i, entry] of (typeof input === "string"
    ? [input]
    : input
  ).entries()) {
    const pasted = typeof entry === "string";
    const label = pasted ? "Nội dung dán" : "Trang " + (i + 1);
    try {
      const source = pasted
        ? { html: entry, pasted: true }
        : await readArchive(entry);
      const errors = new Set<string>();
      const start = pages.length;
      for (const market of markets) {
        try {
          const result = scanMarketHtml(source, market);
          if (result.invalid)
            warnings.push(label + " · " + market + " · " + result.diagnostic);
          pages.push({
            ...result,
            market,
            source:
              "Trang " +
              market +
              " · " +
              (pasted ? "Nội dung đã dán" : "Bản lưu trên thiết bị"),
          });
          if (!pasted) break;
        } catch (error) {
          if (error instanceof Error && !(error instanceof WrongMarketPage))
            errors.add(error.message);
        }
      }
      if (start === pages.length)
        throw Error(
          [...errors].join(" ") ||
            "Cần trang sản phẩm hoặc kết quả tìm kiếm đúng sàn đã chọn.",
        );
    } catch (error) {
      warnings.push(
        label +
          " · " +
          (error instanceof Error ? error.message : "Không đọc được trang."),
      );
    }
  }
  return combinePages(pages, warnings);
}
