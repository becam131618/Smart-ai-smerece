import Papa from "papaparse";
import { normalize } from "./model";

export const columns = [
  "Mã giao dịch",
  "Ngày chi",
  "Mã chiến dịch",
  "Nội dung chi",
  "Số tiền",
  "Tiền tệ",
];
const aliases = [
  [
    "ma giao dich",
    "transaction id",
    "transaction reference",
    "payment id",
    "ma thanh toan",
  ],
  [
    "ngay chi",
    "ngay",
    "ngay giao dich",
    "date",
    "day",
    "transaction date",
    "payment date",
  ],
  ["ma chien dich", "campaign id", "campaign code", "id chien dich"],
  [
    "noi dung chi",
    "mo ta",
    "ten chien dich",
    "campaign name",
    "description",
    "ad name",
    "ten quang cao",
  ],
  [
    "so tien",
    "amount spent",
    "amount",
    "spend",
    "cost",
    "chi phi",
    "so tien da chi",
    "so tien da chi tieu",
    "chi tieu",
  ],
];
const key = (s: string) =>
  normalize(s).replace(/[_-]+/g, " ").replace(/ +/g, " ").trim();
const vnd = /(?:^|[\s([_-])(?:vnd|vnđ|₫|đ|đồng)(?:[\s)\]]|$)/iu;
const base = (s: string) => key(s.replace(vnd, " "));
const currencyCodes = new Set(
  typeof Intl.supportedValuesOf === "function"
    ? Intl.supportedValuesOf("currency")
    : [
        "USD",
        "EUR",
        "GBP",
        "JPY",
        "CNY",
        "KRW",
        "THB",
        "SGD",
        "AUD",
        "CAD",
        "MYR",
        "HKD",
        "TWD",
        "PHP",
        "IDR",
        "INR",
      ],
);
function foreign(title: string) {
  const stripped = title.replace(vnd, " ");
  return (
    /\p{Sc}/u.test(stripped) ||
    stripped
      .toUpperCase()
      .split(/[^A-Z]+/)
      .some((token) => token === "RMB" || currencyCodes.has(token))
  );
}
export type AdMapping = { indices: number[]; confirmed: boolean };
export function adReport(text: string) {
  const parsed = Papa.parse<string[]>(text, {
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", ";", "\t"],
    transform: (s) => s.trim(),
  });
  const [headers, ...rows] = parsed.data;
  if (!rows.length || rows.length > 1000)
    throw Error("Chọn tệp có từ 1 đến 1.000 khoản chi.");
  if (
    parsed.errors.length ||
    headers.length > 120 ||
    headers.some((h) => !h || h.length > 150) ||
    rows.some((r) => r.length !== headers.length)
  )
    throw Error("Kiểm tra số cột, tiêu đề và dấu phân cách CSV.");
  const names = headers.map(key);
  if (new Set(names).size !== names.length)
    throw Error("Tên cột trùng nhau. Đổi tên trước khi nhập.");
  const currencies = names.flatMap((h, i) =>
    /\b(currency|tien te|loai tien|don vi tien)\b/.test(h) ? [i] : [],
  );
  const indices = aliases.map((choices, i) => {
    const matches = headers.flatMap((h, j) =>
      choices.includes(i === 4 ? base(h) : names[j]) ? [j] : [],
    );
    return matches.length === 1 ? matches[0] : -1;
  });
  indices.push(currencies[0] ?? -1);
  const standard =
    names.length === 5 &&
    !headers.some((h) => /[\p{Sc}%]/u.test(h)) &&
    columns.slice(0, 5).every((c) => names.includes(key(c)));
  return { headers, rows, currencies, standard, indices };
}
export type AdReport = ReturnType<typeof adReport>;
export function needsConfirmation(report: AdReport, indices: number[]) {
  return (
    !report.standard &&
    !report.currencies.length &&
    indices[5] < 0 &&
    !vnd.test(report.headers[indices[4]] ?? "")
  );
}
export function mappedAds(report: AdReport, mapping?: AdMapping) {
  const { headers, currencies, rows } = report;
  const indices = mapping?.indices ?? report.indices;
  if (
    indices.length !== 6 ||
    indices.some(
      (j, i) =>
        !Number.isInteger(j) || j < (i === 5 ? -1 : 0) || j >= headers.length,
    )
  )
    throw Error(
      "Chọn đủ năm cột giao dịch. Không dùng báo cáo tổng hợp thiếu mã giao dịch.",
    );
  const [ref, date, code, label, amount, unit] = indices;
  const units = new Set(currencies);
  if (unit >= 0) units.add(unit);
  if (
    new Set(indices.slice(0, 5)).size !== 5 ||
    indices.slice(0, 5).some((j) => units.has(j))
  )
    throw Error("Mỗi trường cần một cột riêng.");
  const title = headers[amount];
  if (
    foreign(title) ||
    /\b(?:currency|tien te|ty le|rate|clicks|impressions|ctr|cpc|cpm|luot nhap|luot hien thi|budget|ngan sach)\b/.test(
      key(title),
    ) ||
    title.includes("%")
  )
    throw Error("Cột số tiền không phù hợp. Chỉ nhận chi phí bằng VND.");
  if (needsConfirmation(report, indices) && !mapping?.confirmed)
    throw Error("Xác nhận số tiền trong tệp là VND trước khi xem.");
  return rows.map((r) => ({
    "ma giao dich": r[ref],
    "ngay chi": r[date],
    "ma chien dich": r[code],
    "noi dung chi": r[label],
    "so tien": r[amount],
    invalidCurrency: [...units].some(
      (i) => !/^(?:vnd|vnđ|₫|đ|đồng|đồng việt nam)$/iu.test(r[i]),
    ),
  }));
}
