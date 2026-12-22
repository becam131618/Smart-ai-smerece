import { rateOf } from "./catalog";
import type { Offer } from "./discovery";
import { identify } from "./marketIdentity";
import { salesSignal, salesText, vietnamDay } from "./marketEvidence";
import {
  proposalSchema,
  type Data,
  type Proposal,
  type Task,
  type Product,
} from "./model";
import { estimate, evidence } from "./shopeeAnalysis";
import { updateIssue } from "./sourceFreshness";
import { duplicate } from "./scout";
import type { Check } from "./sourceCheck";

export function proposalFor(o: Offer, checked: number) {
  return proposalSchema.safeParse({
    ...o.p,
    checked,
    feedCommission: rateOf(o.p),
    max: o.shopee?.max ?? o.p.price,
    ends: o.shopee?.ends,
    rating: o.rating,
  }).data;
}
const money = (n: number) => n.toLocaleString("vi-VN") + " ₫";
export function terms(p: Proposal) {
  const range = p.price !== p.max ? " – " + money(p.max) : "";
  return (
    money(p.price) +
    range +
    " · " +
    p.feedCommission +
    "% · ước tính " +
    money(estimate(p.price, p.feedCommission)!) +
    (range ? " ở giá thấp nhất" : " mỗi đơn hợp lệ")
  );
}
export function reportText(p: Proposal, now: number) {
  const signal = salesSignal(p.weeklySales, now);
  return [
    "Giá và hoa hồng nguồn · " + terms(p),
    "Lượt bán hai tuần đến " + p.weeklySales.end + " · " + salesText(signal),
    p.rating != null && p.rating < 4.5
      ? "Cần xem phản hồi người mua trước khi nhập kho vì điểm đánh giá dưới 4,5/5."
      : signal?.qualified
        ? "Đề xuất xem xét nhập kho vì lượt bán tăng và có hoa hồng."
        : "Cần cập nhật số bán trước khi duyệt.",
    p.rating != null
      ? "Điểm sản phẩm · " + p.rating.toLocaleString("vi-VN") + "/5"
      : "Chưa rõ điểm đánh giá của người mua.",
    !p.seller
      ? "Thiếu tên nhà bán. Kiểm tra cửa hàng gốc."
      : "Nhà bán · " + p.seller,
    !p.sourceUpdatedAt
      ? "Nguồn chưa ghi giờ cập nhật giá."
      : "Giờ nguồn · " + p.sourceUpdatedAt,
    p.max !== p.price ? "Giá theo phân loại. Cần chọn đúng phiên bản." : "",
    p.ends
      ? "Ưu đãi kết thúc " + new Date(p.ends).toLocaleString("vi-VN") + "."
      : "",
    "Hoa hồng thực nhận phụ thuộc điều kiện của sàn.",
  ]
    .filter(Boolean)
    .join("\n");
}

export function matchProposal(
  task: Task,
  check: Check,
  stock: Product[],
  now: number,
) {
  const old = task.proposal;
  if (!old || !task.id.startsWith("source:" + check.feed.market + ":"))
    throw Error("Sai nguồn nhiệm vụ.");
  const id = identify(old.url);
  if (id.market !== check.feed.market) throw Error("Sai sàn sản phẩm.");
  const found = check.items.find(
    (o) => o.p.code === old.code && identify(o.p.url).key === id.key,
  );
  if (!found || found.p.seller !== old.seller || found.p.name !== old.name)
    throw Error("Sản phẩm hoặc nhà bán đã thay đổi. Hãy nghiên cứu lại.");
  if (duplicate(found.p, stock))
    throw Error("Mã hoặc liên kết đã có trong kho.");
  const at = "items" in check.feed ? check.feed.at : check.at;
  if (at > now || vietnamDay(at) !== vietnamDay(now) || now - check.at > 300000)
    throw Error("Cần kiểm tra lại URL hoặc nhập tệp mới hôm nay.");
  const issue = updateIssue(found.p, at, now);
  if (issue) throw Error(issue);
  if (found.shopee?.ends && found.shopee.ends <= now)
    throw Error("Ưu đãi đã hết hạn.");
  if (
    !salesSignal(found.p.weeklySales, now)?.qualified ||
    (rateOf(found.p) ?? 0) <= 0
  )
    throw Error(
      "Nguồn hiện chưa xác nhận đủ hai tuần tăng trưởng và hoa hồng dương. Mở danh mục để kiểm tra.",
    );
  const current = proposalFor(found, check.at);
  if (!current)
    throw Error("Thiếu ảnh gốc hoặc dữ liệu sản phẩm không hợp lệ.");
  return { found, current };
}

export function stockDecision(
  data: Data,
  task: Task,
  check: Check,
  now: number,
  price: number,
  variant: string,
) {
  if (
    !data.tasks.includes(task) ||
    task.agent !== 1 ||
    !data.agents[1].active ||
    !data.agents[0].active ||
    task.review !== "Chờ duyệt" ||
    task.stage === "Hoàn thành"
  )
    throw Error("Nhiệm vụ không còn chờ duyệt hoặc nhân viên đang tạm dừng.");
  const { current, found } = matchProposal(task, check, data.products, now);
  if (
    !Number.isSafeInteger(price) ||
    price < current.price ||
    price > current.max ||
    (current.max !== current.price && !variant.trim())
  )
    throw Error("Cần đúng giá và tên phân loại.");
  const p: Product = {
    ...found.p,
    price,
    name: variant.trim() ? found.p.name + " · " + variant.trim() : found.p.name,
    affiliate: undefined,
    origin: "Danh mục",
    shopeeInfo: evidence(
      { ...found, sourceId: "url" in check.feed ? check.feed.url : undefined },
      check.at,
    ),
  };
  const time = new Date(now).toLocaleString("vi-VN");
  const note =
    "Đã duyệt vào kho · " +
    p.code +
    " · " +
    p.name +
    " · " +
    money(price) +
    " · " +
    current.feedCommission +
    "%";
  const done: Task = {
    ...task,
    approvedStock: { code: p.code, name: p.name, seller: p.seller },
    stage: "Hoàn thành",
    review: "Đã duyệt",
    time,
    result:
      task.result +
      "\n\nĐối chiếu " +
      time +
      "\n" +
      reportText(current, now) +
      "\n" +
      note,
  };
  return {
    products: [p, ...data.products],
    tasks: data.tasks.map((t) => (t === task ? done : t)),
    agents: data.agents.map((a, i) =>
      i > 1 ? a : { ...a, history: [time + " · " + note, ...a.history] },
    ),
  };
}
