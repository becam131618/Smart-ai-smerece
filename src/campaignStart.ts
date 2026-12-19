import type { Plan } from "./director";
import { handoff } from "./handoff";
import type { Data, Product, TeamBrief } from "./model";
import { duplicate } from "./scout";

export function campaignIssue(p: Product, now: number) {
  if (p.shopeeInfo?.ends != null && p.shopeeInfo.ends <= now)
    return "Ưu đãi đã hết hạn. Hãy tìm lại.";
  if (/https?:\/\/|www\./i.test(p.name))
    return "Tên sản phẩm chứa liên kết. Kiểm tra nguồn trước khi giao việc.";
  return "";
}

export function startOfferCampaign(data: Data, plan: Plan, brief?: TeamBrief) {
  const p = plan.product;
  const issue = campaignIssue(p, Date.now());
  if (issue) throw Error(issue);
  if (duplicate(p, data.products))
    throw Error("Mã hoặc liên kết sản phẩm đã tồn tại.");
  const products = [p, ...data.products];
  return {
    products,
    ...handoff({ ...data, products }, plan, { type: "start", brief }),
  };
}
