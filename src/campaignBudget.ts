import { campaignCode } from "./business";
import type { Data, Product } from "./model";

export function trackPlan(
  data: Data,
  p: Product,
  id: string,
  raw: string,
  budget: number,
): Partial<Data> {
  const code = raw.trim();
  if (!code && !budget) return {};
  if (!campaignCode.safeParse(code).success)
    throw Error(
      "Nhập mã chiến dịch dài 1–48 ký tự, bắt đầu bằng chữ hoặc số. Chỉ dùng chữ không dấu, số, gạch ngang và gạch dưới.",
    );
  if (!Number.isSafeInteger(budget) || budget < 0 || budget > 1e9)
    throw Error("Ngân sách phải là số nguyên từ 0 đến 1 tỷ đồng.");
  if (p.origin === "Mẫu" || p.research?.sample)
    throw Error("Chỉ theo dõi chi phí cho sản phẩm thật.");
  const plans = data.campaignPlans;
  if (
    plans.some((plan) => plan.code === code) ||
    data.orders.some((o) => o.campaignCode === code) ||
    data.expenses.some((e) => e.campaignCode === code)
  )
    throw Error("Mã chiến dịch đã sử dụng. Chọn mã khác để tránh gộp số liệu.");
  return { campaignPlans: [{ code, budget, id, product: p.code }, ...plans] };
}
export function knownCampaigns(data: Data) {
  const codes = new Set(data.campaignPlans.map((p) => p.code));
  for (const row of [...data.orders, ...data.expenses])
    if (row.campaignCode) codes.add(row.campaignCode);
  return [...codes].sort((a, b) => a.localeCompare(b, "vi"));
}
