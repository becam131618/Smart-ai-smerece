import { campaignCode, order, today, type Order } from "./business";
import { readCSV } from "./catalog";
import { normalize, type Product } from "./model";
import { productCode } from "./shopee";

export const orderTemplate =
  "Mã đơn hàng,Ngày đặt hàng,Tên sản phẩm,Giá trị đơn hàng,Hoa hồng,Trạng thái hoa hồng,Shop ID,Item ID";
const columns = {
  ref: ["ma don hang", "ma don", "order id", "order sn"],
  date: [
    "ngay dat hang",
    "thoi gian dat hang",
    "order date",
    "order time",
    "purchase time",
  ],
  item: ["ten san pham", "product name", "item name"],
  amount: [
    "gia tri don hang",
    "gia tri don",
    "order amount",
    "order value",
    "purchase value",
  ],
  commission: [
    "hoa hong",
    "tong hoa hong",
    "hoa hong rong",
    "commission",
    "total commission",
    "net commission",
  ],
  status: ["trang thai hoa hong", "commission status", "validation status"],
};
const statuses = new Map<string, Order["status"]>([
  ["cho xac nhan", "Chờ xác nhận"],
  ["pending", "Chờ xác nhận"],
  ["cho duyet", "Chờ xác nhận"],
  ["hoan tat", "Hoàn tất"],
  ["da duyet", "Hoàn tất"],
  ["approved", "Hoàn tất"],
  ["validated", "Hoàn tất"],
  ["da huy", "Đã hủy"],
  ["cancelled", "Đã hủy"],
  ["canceled", "Đã hủy"],
  ["rejected", "Đã hủy"],
  ["tu choi", "Đã hủy"],
  ["hoan tra", "Hoàn trả"],
  ["refunded", "Hoàn trả"],
  ["returned", "Hoàn trả"],
]);
function dong(text: string) {
  const raw = text.replace(/\s*(?:₫|đ|vnd)$/i, "");
  return /^\d+$/.test(raw) ? Number(raw) : NaN;
}
function dateOnly(text: string) {
  const date = text.replace(/[ T](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/, "");
  return date.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$2-$1");
}
export type Entry = {
  line: number;
  ref: string;
  issue?: string;
  reported?: string;
  next?: Order;
  old?: Order;
};
export const fieldKeys = Object.keys(columns) as (keyof typeof columns)[];
export type Mapping = Record<keyof typeof columns, string>;
export function readReport(text: string) {
  const rows = readCSV(text);
  if (!rows.length || rows.length > 1000)
    throw Error("Cần từ 1 đến 1.000 dòng dữ liệu.");
  const keys = Object.keys(rows[0]);
  const fields = {} as Mapping;
  for (const key of fieldKeys) {
    const match = keys.filter((k) => columns[key].includes(k));
    fields[key] = match.length === 1 ? match[0] : "";
  }
  return { rows, keys, fields };
}
export type ReportFile = ReturnType<typeof readReport>;
export function previewOrders(
  input: string | ReportFile,
  stock: Product[],
  orders: Order[],
  day = today(),
): Entry[] {
  const { fields, rows, keys } =
    typeof input === "string" ? readReport(input) : input;
  const campaignHeaders = keys.filter((k) =>
    ["ma chien dich", "campaign code"].includes(k),
  );
  if (campaignHeaders.length > 1)
    throw Error("Chỉ dùng một cột mã chiến dịch.");
  const used = new Set([
    ...campaignHeaders,
    "shop id",
    "item id",
    "model id",
    "variation id",
  ]);
  for (const [i, key] of fieldKeys.entries()) {
    const header = fields[key];
    if (!header || !keys.includes(header) || used.has(header))
      throw Error("Chọn cột riêng cho " + orderTemplate.split(",")[i] + ".");
    used.add(header);
  }
  const refs = rows.map((r) => r[fields.ref].toUpperCase());
  const unique = new Set<string>(),
    duplicates = new Set<string>();
  for (const ref of refs) {
    if (unique.has(ref)) duplicates.add(ref);
    unique.add(ref);
  }
  const ledger = new Map(orders.map((o) => [o.ref, o]));
  const products = new Map<string, Product | null>();
  for (const p of stock) {
    if (!p.url || p.origin === "Mẫu" || p.research?.sample) continue;
    const code = productCode(new URL(p.url));
    if (code) products.set(code, products.has(code) ? null : p);
  }
  return rows.map((r, i): Entry => {
    const ref = refs[i],
      line = i + 1;
    const skip = (issue: string) => ({ line, ref, issue });
    if (!/^[A-Z0-9][A-Z0-9_-]{0,79}$/.test(ref))
      return skip("Kiểm tra mã đơn.");
    if (duplicates.has(ref))
      return skip("Mã lặp trong tệp. Cần một dòng tổng cho mỗi đơn.");
    const shop = r["shop id"],
      itemId = r["item id"];
    if (
      (shop || itemId) &&
      (!/^[1-9]\d{0,18}$/.test(shop ?? "") ||
        !/^[1-9]\d{0,18}$/.test(itemId ?? ""))
    )
      return skip("Cần đủ Shop ID và Item ID dạng số.");
    const productId = shop ? "SH-" + shop + "-" + itemId : undefined;
    const variantId = r["model id"] || r["variation id"] || undefined;
    if (
      variantId &&
      (!productId ||
        !/^\d{1,19}$/.test(variantId) ||
        (r["model id"] &&
          r["variation id"] &&
          r["model id"] !== r["variation id"]))
    )
      return skip("Kiểm tra mã phân loại và mã sản phẩm.");
    const p = productId ? products.get(productId) : undefined;
    if (p === null) return skip("Có nhiều mã kho cho cùng sản phẩm.");
    const name = r[fields.item];
    if (!name || name.length > 300 || /^(?:[=+@-]|https?:)/i.test(name))
      return skip("Kiểm tra tên sản phẩm.");
    const status = statuses.get(normalize(r[fields.status]));
    if (!status) return skip("Chưa nhận diện trạng thái hoa hồng.");
    const date = dateOnly(r[fields.date]);
    const old = ledger.get(ref);
    const code = campaignHeaders.length ? r[campaignHeaders[0]] : "";
    if (code && !campaignCode.safeParse(code).success)
      return skip("Mã chiến dịch không hợp lệ.");
    if (code && old?.campaignCode && code !== old.campaignCode)
      return skip("Khác mã chiến dịch. Kiểm tra sổ.");
    const result = order.safeParse({
      campaignCode: code || old?.campaignCode,
      ref,
      date,
      sourceItem: name,
      productId: productId ?? old?.productId,
      variantId,
      item: p
        ? p.code + " · " + p.name
        : !productId && old?.sourceItem === name
          ? old.item
          : name,
      status,
      amount: dong(r[fields.amount]),
      commission: dong(r[fields.commission]),
      kind: "Affiliate",
      source: "Shopee CSV",
      customerId: old?.customerId ?? "",
      cost: old?.cost,
      paid: old?.paid ?? false,
    });
    if (old && old.source !== "Shopee CSV")
      return skip("Trùng mã đã ghi từ nguồn khác.");
    if (old?.paid) return skip("Đã đánh dấu nhận tiền. Đối chiếu thủ công.");
    if (!result.success || date > day || date < "2000-01-01")
      return skip(
        "Kiểm tra ngày, số tiền nguyên và hoa hồng không vượt giá trị đơn.",
      );
    const next = result.data;
    if (old) {
      if (
        old.kind !== "Affiliate" ||
        old.date !== date ||
        old.amount !== next.amount ||
        (old.productId &&
          old.productId !== productId &&
          (productId || old.sourceItem !== name)) ||
        (old.variantId && old.variantId !== variantId) ||
        (old.item !== next.item &&
          !(old.productId && old.productId === productId))
      )
        return skip("Khác ngày, giá trị, loại hoặc sản phẩm. Kiểm tra sổ.");
      if (
        old.campaignCode === next.campaignCode &&
        old.status === status &&
        old.commission === next.commission &&
        old.productId === next.productId &&
        old.variantId === variantId &&
        old.item === next.item
      )
        return skip("Đã có trong sổ, không đổi.");
      if (
        old.status === "Hoàn trả" ||
        old.status === "Đã hủy" ||
        (old.status === "Hoàn tất" && status === "Chờ xác nhận")
      )
        return skip("Trạng thái mâu thuẫn. Đối chiếu thủ công.");
    }
    return { line, ref, next, old, reported: name };
  });
}
export function mergeOrders(orders: Order[], selected: Entry[]) {
  if (!selected.length) throw Error("Chọn ít nhất một đơn.");
  const current = new Map(orders.map((o) => [o.ref, o]));
  const changes = new Map<string, Order>();
  for (const { ref, old, next } of selected) {
    if (
      !next ||
      changes.has(ref) ||
      next.ref !== ref ||
      current.get(ref) !== old
    )
      throw Error("Sổ đã thay đổi. Hãy đọc lại tệp.");
    changes.set(ref, next);
  }
  return [...changes.values(), ...orders.filter((o) => !changes.has(o.ref))];
}
