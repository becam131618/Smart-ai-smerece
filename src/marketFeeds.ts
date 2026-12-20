import { get, set } from "idb-keyval";
import { readShopeeFile } from "./shopee";
import { parseCatalog } from "./catalog";
import { identify } from "./scout";
import { publicHttps, normalize } from "./model";
import { catalogURL } from "./sheets";
import type { Offer } from "./discovery";

export const feedMarkets = [
  "Shopee",
  "Lazada",
  "TikTok Shop",
  "Droppii",
] as const;
export type Market = (typeof feedMarkets)[number];
export type Feed = { market: Market; at: number; count: number } & (
  { url: string } | { items: Offer[] }
);
const key = "commerce-market-feeds-v1";
export const loadFeeds = async () => (await get<Feed[]>(key)) ?? [];
export const storeFeeds = (feeds: Feed[]) => set(key, feeds);

export function parseFeed(market: Market, text: string, at: number): Offer[] {
  const shopee = market === "Shopee" ? readShopeeFile(text, at) : undefined;
  const counters =
    market === "Lazada" || market === "TikTok Shop"
      ? new Map<string, number>()
      : undefined;
  const catalog = shopee ?? parseCatalog(text, true, counters);
  if (catalog.invalid)
    throw Error(
      catalog.invalid +
        " dòng lỗi, trùng hoặc ngoài kỳ. Kiểm tra lại trước khi lưu.",
    );
  const rows: Offer[] =
    "rows" in catalog
      ? catalog.rows
      : catalog.items.map((p) =>
          counters?.has(p.code) ? { p, sold: counters.get(p.code) } : { p },
        );
  if (!rows.length || rows.length > 1000) throw Error("Cần 1–1.000 sản phẩm.");
  const ids = new Set<string>();
  for (const [i, { p }] of rows.entries()) {
    const line = "Mục " + (i + 1) + " · ";
    if (!p.url || p.origin === "Mẫu" || p.research?.sample)
      throw Error(line + "Cần sản phẩm thật có liên kết gốc.");
    const id = identify(p.url);
    if (
      id.market !== market ||
      (market === "Droppii"
        ? !new URL(p.url).pathname.replaceAll("/", "")
        : !id.code)
    )
      throw Error(
        line +
          "Dùng liên kết sản phẩm đầy đủ của " +
          market +
          ", bỏ link rút gọn hoặc trang chủ.",
      );
    if (ids.has(id.key)) throw Error(line + "Liên kết sản phẩm trùng.");
    ids.add(id.key);
    if (!publicHttps.safeParse(p.photo).success)
      throw Error(line + "Thiếu ảnh HTTPS từ nguồn.");
  }
  return rows;
}

async function download(url: string, signal: AbortSignal) {
  if (!publicHttps.safeParse(url).success)
    throw Error("Cần URL HTTPS công khai, không có thông tin đăng nhập.");
  const res = await fetch(catalogURL(url), {
    signal,
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "no-referrer",
  });
  if (!res.ok) throw Error("Nguồn trả lỗi HTTP " + res.status);
  if (Number(res.headers.get("content-length")) > 5000000)
    throw Error("Tệp vượt 5 MB.");
  const file = await res.blob();
  if (file.size > 5000000) throw Error("Tệp vượt 5 MB.");
  return file;
}
export async function inspectFeed(
  market: Market,
  input: File | string,
  signal: AbortSignal,
) {
  const file =
    typeof input === "string" ? await download(input, signal) : input;
  if (file.size > 5000000) throw Error("Tệp vượt 5 MB.");
  const at = Date.now();
  const items = parseFeed(market, await file.text(), at);
  const meta = { market, at, count: items.length };
  const feed: Feed =
    typeof input === "string" ? { ...meta, url: input } : { ...meta, items };
  return { feed, items, at };
}

export async function connectFeed(
  market: Market,
  input: File | string,
  signal: AbortSignal,
) {
  return (await inspectFeed(market, input, signal)).feed;
}

export async function scanFeeds(
  feeds: Feed[],
  filter: string,
  signal: AbortSignal,
) {
  return Promise.all(
    feeds
      .filter((f) => !filter || normalize(f.market) === filter)
      .map(async (feed) => {
        const { market } = feed;
        try {
          const live = "url" in feed;
          const items = live
            ? parseFeed(
                market,
                await (await download(feed.url, signal)).text(),
                Date.now(),
              )
            : feed.items;
          const source =
            market +
            (live
              ? " · URL vừa đọc"
              : " · Tệp nhập " + new Date(feed.at).toLocaleString("vi-VN"));
          const now = Date.now();
          const active = items.filter(
            (o) => !o.shopee?.ends || o.shopee.ends > now,
          );
          const warnings =
            active.length === items.length
              ? []
              : [
                  "Đã bỏ " +
                    (items.length - active.length) +
                    " ưu đãi hết hạn.",
                ];
          if (market === "Lazada" || market === "TikTok Shop") {
            const incomplete = active.filter(
              (o) => !o.p.weeklySales && (o.sold == null || !live),
            ).length;
            if (incomplete)
              warnings.push(
                incomplete +
                  " mục thiếu số bán hai tuần. Để tính tự động, dùng URL có tổng bán tích lũy và giờ cập nhật.",
              );
          }
          if (!live && now - feed.at >= 7 * 86400000)
            warnings.push(
              "Tệp đã lưu từ 7 ngày trở lên. Kiểm tra lại giá và hoa hồng.",
            );
          return {
            market,
            live,
            savedAt: feed.at,
            source,
            items: active.map((o) => ({
              ...o,
              source,
              sourceId: live ? feed.url : "file-" + market,
            })),
            warnings,
          };
        } catch {
          return {
            market,
            live: "url" in feed,
            savedAt: feed.at,
            source: market,
            items: null,
            warnings: [
              "Chưa đọc được danh mục. Kiểm tra quyền đọc, dữ liệu và tên miền sản phẩm.",
            ],
          };
        }
      }),
  );
}
