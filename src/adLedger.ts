import { readCSV } from "./catalog";
import { expense, type Expense } from "./finance";
import { today } from "./business";
import { knownCampaigns } from "./campaignBudget";
import type { Data } from "./model";

export const adTemplate =
  "Mã giao dịch,Ngày chi,Mã chiến dịch,Nội dung chi,Số tiền";
const prefix = "ad-csv:";
export function transaction(e: Expense) {
  return e.id.startsWith(prefix) ? e.id.slice(prefix.length) : undefined;
}
export type AdRow = {
  line: number;
  ref: string;
  entry?: Expense;
  issue?: string;
  warning?: string;
};
const fingerprint = (e: Expense) => e.date + "|" + e.amount;
export function readAds(text: string, data: Data, day = today()): AdRow[] {
  const rows = readCSV(text);
  if (!rows.length || rows.length > 1000)
    throw Error("Chọn tệp có từ 1 đến 1.000 khoản chi.");
  const keys = Object.keys(rows[0]);
  if (
    keys.length !== 5 ||
    ![
      "ma giao dich",
      "ngay chi",
      "ma chien dich",
      "noi dung chi",
      "so tien",
    ].every((k) => keys.includes(k))
  )
    throw Error("Dùng đúng năm cột trong mẫu chi quảng cáo.");
  const known = new Set(knownCampaigns(data));
  const ledger = new Map(data.expenses.map((e) => [e.id, e]));
  const refs = new Map<string, number>();
  const amounts = new Map<string, number>();
  for (const row of rows) {
    const ref = row["ma giao dich"];
    refs.set(ref, (refs.get(ref) ?? 0) + 1);
  }
  for (const e of data.expenses) amounts.set(fingerprint(e), 1);
  const checked = rows.map((r, i): AdRow => {
    const ref = r["ma giao dich"];
    const base = { line: i + 1, ref };
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(ref))
      return { ...base, issue: "Mã giao dịch không hợp lệ." };
    if (refs.get(ref)! > 1)
      return { ...base, issue: "Mã giao dịch lặp trong tệp." };
    const date = r["ngay chi"].replace(
      /^(\d{2})\/(\d{2})\/(\d{4})$/,
      "$3-$2-$1",
    );
    const value = r["so tien"];
    const parsed = expense.safeParse({
      id: prefix + ref,
      date,
      label: r["noi dung chi"],
      campaignCode: r["ma chien dich"],
      amount: /^\d+$/.test(value) ? Number(value) : NaN,
    });
    if (!parsed.success || date > day || date < "2000-01-01")
      return {
        ...base,
        issue:
          "Kiểm tra ngày, mã chiến dịch, nội dung và số đồng nguyên dương.",
      };
    const entry = parsed.data;
    const old = ledger.get(entry.id);
    if (old)
      return {
        ...base,
        issue:
          old.date === date &&
          old.amount === entry.amount &&
          old.campaignCode === entry.campaignCode &&
          old.label === entry.label
            ? "Đã có trong sổ."
            : "Mã đã có nhưng dữ liệu khác. Kiểm tra sổ.",
      };
    const key = fingerprint(entry);
    amounts.set(key, (amounts.get(key) ?? 0) + 1);
    return { ...base, entry };
  });
  return checked.map((row) => {
    const e = row.entry;
    if (!e) return row;
    const warning = [
      !known.has(e.campaignCode!) && "Mã chiến dịch mới.",
      amounts.get(fingerprint(e))! > 1 &&
        "Trùng ngày và số tiền trong sổ hoặc tệp. Chỉ chọn nếu là khoản khác.",
    ]
      .filter(Boolean)
      .join(" ");
    return { ...row, warning };
  });
}

export function mergeAds(text: string, data: Data, selected: AdRow[]) {
  const fresh = new Map(readAds(text, data).map((row) => [row.line, row]));
  const entries = selected.map((row) => {
    const current = fresh.get(row.line);
    if (!current?.entry || JSON.stringify(current) !== JSON.stringify(row))
      throw Error("Dữ liệu đã đổi. Chọn lại tệp để kiểm tra.");
    fresh.delete(row.line);
    return current.entry;
  });
  if (!entries.length) throw Error("Chọn khoản cần ghi.");
  return [...entries, ...data.expenses];
}
