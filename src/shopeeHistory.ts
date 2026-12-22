import { del, get, update } from "idb-keyval";
import type { Offer } from "./discovery";
import { salesSignal, vietnamDay } from "./marketEvidence";
import { readShopeeFile } from "./shopee";

const key = "smart-shopee-weekly-v1";
export type History = {
  prices?: Record<string, Record<string, number>>;
  days: Record<string, Record<string, number>>;
  latest: string;
  items: Offer[];
};

export function shift(day: string, offset: number) {
  return new Date(Date.parse(day) + offset * 86400000)
    .toISOString()
    .slice(0, 10);
}

export function checkpoints(end: string) {
  return [shift(end, -14), shift(end, -7), end];
}

export function addDay(
  old: History | undefined,
  day: string,
  text: string,
  at = Date.now(),
): History {
  const today = vietnamDay(at);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    day >= today ||
    day < shift(today, -21) ||
    !Number.isFinite(Date.parse(day)) ||
    shift(day, 0) !== day
  )
    throw Error(
      "Chọn một ngày đã kết thúc trong 21 ngày qua theo giờ Việt Nam.",
    );
  // Historical promotions are checked on their observation day, not at import time.
  const parsed = readShopeeFile(text, Date.parse(day + "T23:59:59+07:00"));
  if (!parsed)
    throw Error("Dùng tệp sản phẩm Shopee CSV hoặc JSON có cột Sales.");
  if (parsed.invalid)
    throw Error(
      "Tệp có dòng lỗi, trùng hoặc ngoài kỳ ưu đãi. Kiểm tra lại trước khi lưu mốc.",
    );
  const counts: Record<string, number> = {};
  for (const row of parsed.rows) {
    if (row.sold == null)
      throw Error("Thiếu tổng lượt bán (Sales). Mốc cũ vẫn được giữ.");
    counts[row.p.code] = row.sold;
  }
  if (!parsed.rows.length) throw Error("Tệp chưa có sản phẩm.");
  const days = Object.fromEntries(
    Object.entries(old?.days ?? {}).filter(
      ([d]) => d >= shift(today, -21) && d < today,
    ),
  );
  days[day] = counts;
  const prices = Object.fromEntries(
    Object.entries(old?.prices ?? {}).filter(([d]) => days[d]),
  );
  prices[day] = Object.fromEntries(
    parsed.rows.map(({ p }) => [p.code, p.price]),
  );
  if (old && days[old.latest] && old.latest > day)
    return { ...old, days, prices };
  return { days, prices, latest: day, items: parsed.rows };
}

export function pricePath(history: History, code: string) {
  const values = checkpoints(history.latest).map(
    (d) => history.prices?.[d]?.[code],
  );
  const [start, mid, last] = values;
  if (start == null || mid == null || last == null) return;
  const fell = mid < start || last < mid;
  const label = fell
    ? "Giá giảm ít nhất một lần"
    : "Giá không giảm giữa các mốc";
  const text =
    "Giá thấp nhất theo tệp đến " +
    history.latest +
    " · " +
    [start, mid, last].map((n) => n.toLocaleString("vi-VN")).join(" → ") +
    " ₫ · " +
    label;
  return { fell, label, text, values: [start, mid, last] };
}

export function weeklyOffers(history: History, at = Date.now()) {
  const { latest, days, items } = history;
  const [start, mid] = checkpoints(latest);
  const offers: Offer[] = [];
  let reset = 0,
    missing = 0,
    expired = 0;
  const today = vietnamDay(at);
  const stale = latest >= today || latest < shift(today, -7);
  if (!stale)
    for (const item of items) {
      if (item.shopee?.ends && item.shopee.ends <= at) {
        expired++;
        continue;
      }
      const code = item.p.code;
      const a = days[start]?.[code],
        b = days[mid]?.[code],
        c = days[latest]?.[code];
      let weeklySales;
      let change;
      if (a == null || b == null || c == null) missing++;
      else if (a > b || b > c) {
        reset++;
        change = "Tổng đã bán bị giảm. Hãy kiểm tra lại các mốc.";
      } else {
        weeklySales = { previous: b - a, current: c - b, end: latest };
        change =
          "Tổng đã bán · " +
          [a, b, c].map((n) => n.toLocaleString("vi-VN")).join(" → ");
      }
      const price = weeklySales ? pricePath(history, code) : undefined;
      if (weeklySales) change += " · " + (price?.text ?? "Chưa đủ ba mốc giá");
      offers.push({
        ...item,
        p: { ...item.p, weeklySales },
        change,
        source: "Tệp Shopee đã lưu · " + latest,
      });
    }
  const comparisons = offers
    .flatMap((item) => {
      const sales = salesSignal(item.p.weeklySales, at);
      if (!sales?.qualified) return [];
      const price = pricePath(history, item.p.code);
      return [{ item, sales, price }];
    })
    .sort((a, b) => b.sales.delta - a.sales.delta);
  return {
    offers,
    reset,
    missing,
    expired,
    rising: comparisons.length,
    stale,
    comparisons,
  };
}

export const getHistory = () => get<History>(key);
export const clearHistory = () => del(key);
export async function saveDay(file: File, day: string, replace: boolean) {
  if (file.size > 5000000) throw Error("Tệp vượt quá 5 MB.");
  const text = await file.text();
  await update<History>(key, (old) => {
    if (old?.days[day] && !replace)
      throw Error("Mốc đã tồn tại. Hãy tải lại để kiểm tra.");
    try {
      return addDay(old, day, text);
    } catch (error) {
      if (
        error instanceof SyntaxError ||
        (error instanceof Error && error.name === "ZodError")
      )
        throw Error("Kiểm tra định dạng tệp và giới hạn 1.000 sản phẩm.");
      throw error;
    }
  });
}
