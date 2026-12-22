import { identify } from "./marketIdentity";
import { bundle, slot } from "./campaign";
import { campaignIssue } from "./campaignStart";
import type { Data, Task } from "./model";
import { stockDecision } from "./proposal";
import type { Check } from "./sourceCheck";

export function plannedStart(now: number) {
  const day = new Date(now);
  day.setDate(day.getDate() + 1);
  day.setHours(19, 0, 0, 0);
  return day.getTime();
}

export function proposalCampaign(
  data: Data,
  task: Task,
  check: Check,
  now: number,
  price: number,
  variant: string,
  start: number,
) {
  const approved = stockDecision(data, task, check, now, price, variant);
  return campaignAfterStock(data, task, approved, now, start);
}

export function campaignAfterStock(
  data: Data,
  task: Task,
  approved: ReturnType<typeof stockDecision>,
  now: number,
  start: number,
  product = approved.products[0],
) {
  const issue = campaignIssue(product, now);
  if (issue) throw Error(issue);
  if (!data.agents[3].active || !data.agents[4].active)
    throw Error(
      "Nhân viên nội dung hoặc Marketing đang tạm dừng. Bạn vẫn có thể chỉ lưu kho.",
    );
  if (!Number.isFinite(start) || start <= now)
    throw Error("Chọn giờ dự kiến trong tương lai.");
  const drafts = bundle(product, start, "", "");
  const campaignId = drafts[0].id;
  const end = product.shopeeInfo?.ends;
  const slots = drafts.flatMap((d) => {
    const s = slot(d);
    return s ? [s] : [];
  });
  if (end != null && slots.some((s) => s.at >= end))
    throw Error(
      "Ưu đãi hết hạn trước khi kết thúc kế hoạch. Chọn giờ sớm hơn hoặc chỉ lưu kho.",
    );
  const time = new Date(now).toLocaleString("vi-VN");
  const name = product.code + " · " + product.name;
  function assignment(agent: number, title: string, result: string): Task {
    return {
      id: crypto.randomUUID(),
      campaignId,
      title: title + " · " + name,
      agent,
      stage: "Đang làm",
      review: "Chờ duyệt",
      time,
      result,
    };
  }
  const content = assignment(
    3,
    "Rà soát nội dung",
    "Đã soạn 4 bản nháp theo mẫu cho Facebook, TikTok, YouTube Shorts và tư vấn khách hàng. Kiểm tra giá, phân loại và hình ảnh gốc trước khi duyệt từng bản.",
  );
  const marketing = assignment(
    4,
    "Rà soát kế hoạch Marketing",
    [
      "Dự kiến theo giờ thiết bị",
      ...slots.map(
        (s) => s.channel + " · " + new Date(s.at).toLocaleString("vi-VN"),
      ),
      "Kiểm tra liên kết tiếp thị và điều kiện hoa hồng trước khi dùng. Chưa lên lịch hay đặt ngân sách.",
    ].join("\n"),
  );
  const tasks = [
    content,
    marketing,
    ...approved.tasks.map((t) => (t.id === task.id ? { ...t, campaignId } : t)),
  ];
  const agents = approved.agents.map((a, i) => {
    const note =
      i === 0
        ? "Bàn giao nội dung và Marketing · " + name
        : i === 3
          ? content.title
          : i === 4
            ? marketing.title
            : "";
    return note ? { ...a, history: [time + " · " + note, ...a.history] } : a;
  });
  return { ...approved, agents, tasks, drafts: [...drafts, ...data.drafts] };
}

// Older reports record the approved variant in the stock decision line.
export function stockedProduct(data: Data, task: Task) {
  const source = task.publicListing ?? task.proposal;
  if (
    !source ||
    task.agent !== 1 ||
    task.stage !== "Hoàn thành" ||
    task.review !== "Đã duyệt" ||
    task.campaignId ||
    !task.id.startsWith(task.publicListing ? "public:" : "source:")
  )
    return;
  const p = data.products.find((p) => p.code === source.code);
  if (
    !p?.url ||
    p.origin !== "Danh mục" ||
    identify(p.url).key !== identify(source.url).key ||
    !(p.name === source.name || p.name.startsWith(source.name + " · ")) ||
    (task.approvedStock
      ? task.approvedStock.code !== p.code ||
        task.approvedStock.name !== p.name ||
        task.approvedStock.seller !== p.seller
      : !task.result.includes(
          "\nĐã duyệt vào kho · " + p.code + " · " + p.name + " · ",
        ))
  )
    return;
  return p;
}

export function pendingHandoffs(data: Data) {
  const used = new Set(
    data.drafts.filter((d) => d.campaign).map((d) => d.code),
  );
  return data.tasks.flatMap((task) => {
    const product = stockedProduct(data, task);
    if (!product || used.has(product.code)) return [];
    used.add(product.code);
    return [{ task, product }];
  });
}

export function resumeCampaign(
  data: Data,
  task: Task,
  now: number,
  start: number,
) {
  const entry = pendingHandoffs(data).find((entry) => entry.task === task);
  if (!entry)
    throw Error(
      "Kiểm tra lại báo cáo, sản phẩm trong kho hoặc chiến dịch đã tạo.",
    );
  if (!data.agents[0].active || !data.agents[2].active)
    throw Error("Giám đốc và quản lý sản phẩm cần sẵn sàng.");
  const { products, tasks, agents } = data;
  return campaignAfterStock(
    data,
    task,
    { products, tasks, agents },
    now,
    start,
    entry.product,
  );
}
