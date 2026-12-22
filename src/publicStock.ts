import type { Data, Task, Product } from "./model";
import { duplicate } from "./scout";
import { campaignIssue } from "./campaignStart";
import { campaignAfterStock } from "./proposalCampaign";

export function stockBlocker(data: Data, task: Task) {
  const p = task.publicListing;
  if (
    !p ||
    task.proposal ||
    task.agent !== 1 ||
    !task.id.startsWith("public:") ||
    !task.result.trim()
  )
    return "Cần báo cáo nghiên cứu sản phẩm công khai.";
  if (!data.tasks.includes(task))
    return "Lưu thay đổi nhiệm vụ trước khi nhập kho.";
  if (
    task.stage === "Hoàn thành" ||
    task.campaignId ||
    !task.review ||
    task.review === "Từ chối"
  )
    return "Báo cáo đã đóng hoặc bị từ chối.";
  if (duplicate(p, data.products)) return "Mã hoặc liên kết đã có trong kho.";
  if (
    !data.agents[0].active ||
    !data.agents[1].active ||
    !data.agents[2].active
  )
    return "Giám đốc, nhân viên nghiên cứu và quản lý sản phẩm cần sẵn sàng.";
  return "";
}
type Decision = {
  price: string;
  variant: string;
  seller: string;
  confirmed: boolean;
  start?: number;
};
export function publicStock(
  data: Data,
  task: Task,
  input: Decision,
  now: number,
) {
  const old = task.publicListing;
  const issue = stockBlocker(data, task);
  if (issue || !old) throw Error(issue);
  if (!input.confirmed)
    throw Error("Cần xác nhận đã đối chiếu sản phẩm trên sàn.");
  const price = Number(input.price);
  if (!/^[1-9]\d*$/.test(input.price) || !Number.isSafeInteger(price))
    throw Error("Nhập giá bằng đồng, chỉ dùng chữ số.");
  const variant = input.variant.trim(),
    seller = input.seller.trim();
  if (
    variant.length > 120 ||
    seller.length > 200 ||
    /https?:\/\/|www\./i.test(variant + " " + seller)
  )
    throw Error("Kiểm tra tên nhà bán và phân loại.");
  const p: Product = {
    code: old.code,
    category: old.category,
    url: old.url,
    photo: old.photo,
    name: old.name + (variant ? " · " + variant : ""),
    price,
    seller: seller || undefined,
    origin: "Danh mục",
  };
  const problem = campaignIssue(p, now);
  if (problem) throw Error(problem);
  const time = new Date(now).toLocaleString("vi-VN");
  const note =
    "Đã duyệt vào kho · " +
    p.code +
    " · " +
    p.name +
    " · " +
    price.toLocaleString("vi-VN") +
    " ₫" +
    (seller ? " · " + seller : "");
  const done: Task = {
    ...task,
    approvedStock: { code: p.code, name: p.name, seller: p.seller },
    review: "Đã duyệt",
    stage: "Hoàn thành",
    time,
    result:
      task.result +
      "\n\nNgười dùng đối chiếu lúc " +
      time +
      " · Giá báo cáo " +
      old.price.toLocaleString("vi-VN") +
      " ₫\n" +
      note +
      "\nChưa xác minh hoa hồng.",
  };
  const patch = {
    products: [p, ...data.products],
    tasks: data.tasks.map((t) => (t === task ? done : t)),
    agents: data.agents.map((a, i) =>
      i > 2 ? a : { ...a, history: [time + " · " + note, ...a.history] },
    ),
  };
  if (input.start === undefined) return { ...patch, drafts: data.drafts };
  return campaignAfterStock(data, task, patch, now, input.start);
}
