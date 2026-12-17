import { affiliate, type Product } from "./model";
import { readCSV } from "./catalog";
import { identify } from "./scout";

export function affiliateRows(text: string) {
  const rows = readCSV(text);
  if (!rows.length || rows.length > 1000) throw Error("Cần 1–1.000 dòng");
  return rows.map((row) => ({
    code: row["ma san pham"] || row.sku || row.code || row["product id"] || "",
    network: row["nen tang"] || row.network || row.platform || "",
    url:
      row["lien ket tiep thi"] ||
      row["affiliate link"] ||
      row["affiliate url"] ||
      "",
    rate: row["hoa hong"] || row["commission rate"] || row.commission || "",
  }));
}
type Input = ReturnType<typeof affiliateRows>[number];
export function review(rows: Input[], products: Product[]) {
  const codes = rows.map((r) => r.code.trim().toUpperCase());
  const urls = rows.map((r) => r.url.trim());
  return rows.map((r, index) => {
    const code = codes[index];
    const p = products.find((x) => x.code === code);
    const percent = r.rate.trim().replace(/%$/, "").replace(",", ".");
    const parsed = affiliate.safeParse({
      ...r,
      url: urls[index],
      rate: /^\d+(\.\d+)?$/.test(percent) ? Number(percent) : NaN,
    });
    const invalid = (error: string) => ({ code, error, product: undefined });
    if (!p) return invalid("Không tìm thấy mã trong kho");
    if (codes.indexOf(code) !== codes.lastIndexOf(code))
      return invalid("Trùng mã trong tệp");
    if (!parsed.success)
      return invalid("Kiểm tra nền tảng, URL HTTPS và hoa hồng 0–100%");
    const a = parsed.data;
    if (
      urls.indexOf(a.url) !== urls.lastIndexOf(a.url) ||
      products.some(
        (x) =>
          x.code !== code && (x.affiliate?.url === a.url || x.url === a.url),
      )
    )
      return invalid("Liên kết đã gắn với mã khác");
    const target = identify(a.url).code;
    const expected =
      (p.url && identify(p.url).code) ||
      (/^(SH|LZ|TT)-\d/.test(code) ? code : "");
    if (target && expected && target !== expected)
      return invalid("Mã trên liên kết khác sản phẩm trong kho");
    return { code, error: "", product: { ...p, affiliate: a } };
  });
}
