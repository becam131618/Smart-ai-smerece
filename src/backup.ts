import type { Data } from "./model";
export function backupFile(data: Data) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return new File([JSON.stringify(data)], "smart-ai-" + stamp + ".json", {
    type: "application/json",
  });
}
export function summary(data: Data) {
  return [
    data.products.length + " sản phẩm",
    data.customers.length + " khách",
    data.orders.length + " đơn",
    data.expenses.length + " khoản chi chung",
    ...(data.adProfiles.length
      ? [data.adProfiles.length + " mẫu cột quảng cáo"]
      : []),
    ...(data.campaignPlans.length
      ? [data.campaignPlans.length + " kế hoạch chiến dịch"]
      : []),
    data.drafts.length + " bản nháp",
    data.teams.length + " quy trình bàn giao",
    data.brand?.name ?? "chưa chọn thương hiệu",
  ].join(" · ");
}
