import { category, identify } from "./scout";
import { listingFromHtml } from "./pageInfo";
import type { Product } from "./model";
// Safari saves a binary property list. Follow only the main document's fields,
// never decode subframes, scripts, cookies or the resource collection.
export function mainResource(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  const trailer = bytes.length - 32;
  const error = () => new Error("Tệp lưu trang Safari không hợp lệ.");
  function uint(offset: number, width: number) {
    if (
      ![1, 2, 4, 8].includes(width) ||
      offset < 0 ||
      offset + width > bytes.length
    )
      throw error();
    let n = 0;
    for (let i = 0; i < width; i++) n = n * 256 + bytes[offset + i];
    if (!Number.isSafeInteger(n)) throw error();
    return n;
  }
  const utf8 = new TextDecoder();
  if (trailer < 8 || utf8.decode(bytes.subarray(0, 8)) !== "bplist00")
    throw error();
  const offsetWidth = bytes[trailer + 6],
    refWidth = bytes[trailer + 7];
  const count = uint(trailer + 8, 8),
    root = uint(trailer + 16, 8),
    table = uint(trailer + 24, 8);
  if (table < 8 || table + count * offsetWidth > trailer) throw error();
  function object(id: number) {
    if (id >= count) throw error();
    let pos = uint(table + id * offsetWidth, offsetWidth);
    if (pos < 8 || pos >= table) throw error();
    const marker = bytes[pos++];
    const type = marker >> 4;
    let length = marker & 15;
    if (length === 15) {
      const size = bytes[pos++];
      if (size < 16 || size > 19) throw error();
      const width = 2 ** (size - 16);
      length = uint(pos, width);
      pos += width;
    }
    const end =
      pos + length * (type === 13 ? 2 * refWidth : type === 6 ? 2 : 1);
    if (end > table) throw error();
    return { type, length, pos, end };
  }
  function string(id: number) {
    const { type, pos, end } = object(id);
    if ((type !== 5 && type !== 6) || end - pos > 16384) throw error();
    return (type === 6 ? new TextDecoder("utf-16be") : utf8).decode(
      bytes.subarray(pos, end),
    );
  }
  function field(id: number, key: string) {
    const { type, pos, length } = object(id);
    if (type !== 13 || length > 128) throw error();
    for (let i = 0; i < length; i++) {
      if (string(uint(pos + i * refWidth, refWidth)) === key)
        return uint(pos + (length + i) * refWidth, refWidth);
    }
    throw error();
  }
  const main = field(root, "WebMainResource");
  const url = string(field(main, "WebResourceURL"));
  const { type, pos, end } = object(field(main, "WebResourceData"));
  if (
    type !== 4 ||
    end - pos > 6000000 ||
    !/^text\/html\b/i.test(string(field(main, "WebResourceMIMEType")))
  )
    throw error();
  return { url, html: utf8.decode(bytes.subarray(pos, end)) };
}

export async function readArchive(file: File) {
  if (!file.size || file.size > 30000000)
    throw Error("Chọn tệp lưu trang tối đa 30 MB.");
  if (/\.webarchive$/i.test(file.name))
    return mainResource(await file.arrayBuffer());
  if (/\.html?$/i.test(file.name) && file.size <= 6000000)
    return { html: await file.text(), url: undefined };
  throw Error("Chọn tệp .webarchive của Safari hoặc tệp .html tối đa 6 MB.");
}

export async function archiveProduct(file: File): Promise<Product> {
  const source = await readArchive(file);
  const result = listingFromHtml(source.html, source.url);
  const url = new URL(result.url);
  const info = identify(url.href);
  if (info.market === "Shopee" && !info.code)
    throw Error(
      "Chưa xác định được mã sản phẩm Shopee. Hãy lưu trang chi tiết sau khi trang tải xong.",
    );
  if (!result.photo && !result.name && !result.price)
    throw Error("Trang không có thông tin sản phẩm đọc được.");
  if (!result.photo)
    throw Error(
      "Trang chưa có ảnh sản phẩm công khai. Thử lưu lại trang chi tiết sau khi ảnh hiện ra.",
    );
  if (info.market === "Shopee") url.search = "";
  url.hash = "";
  const name = result.name || info.slug;
  return {
    code: info.code || "SP-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
    name,
    category: category(name) ?? "",
    price: result.price ?? 0,
    photo: result.photo,
    url: url.href,
    origin: "Tự nhập",
  };
}
