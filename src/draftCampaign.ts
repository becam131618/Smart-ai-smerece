import { bundle, slot } from "./campaign";
import { campaignIssue } from "./campaignStart";
import { assignedDraft } from "./contentAssignment";
import { draftCheck } from "./draftCheck";
import { available, localTime } from "./schedule";
import type { Data, Draft, Task } from "./model";

export function canExpand(data: Data, d: Draft) {
  return (
    !d.sample &&
    !d.packId &&
    !d.campaign &&
    !!d.link &&
    (d.format === "Bài Facebook" || d.format === "Kịch bản TikTok") &&
    available(data, d) &&
    !data.teams.some((t) => t.drafts.includes(d.id)) &&
    !data.posts.some((post) => post.source.id === d.id)
  );
}

export function expandDraft(
  data: Data,
  source: Draft,
  start: number,
  now: number,
) {
  const product = data.products.find((p) => p.code === source.code);
  if (!product || !data.drafts.includes(source) || !canExpand(data, source))
    throw Error("Kiểm tra lại bản đã duyệt, sản phẩm và lịch đăng.");
  const issue = campaignIssue(product, now);
  if (issue) throw Error(issue);
  if (!Number.isFinite(start) || start <= now)
    throw Error("Chọn giờ bắt đầu trong tương lai.");
  for (const i of [3, 4, 5])
    if (!data.agents[i].active)
      throw Error(
        data.agents[i].name + " đang tạm dừng. Hãy bật lại trong Văn phòng AI.",
      );
  const campaign = { id: crypto.randomUUID(), start };
  const group = bundle(product, start, "", "").map((d) => ({
    ...(d.format === source.format ? source : d),
    campaign,
  }));
  const times: string[] = [];
  for (const d of group) {
    const reason = draftCheck(product, d, now);
    if (reason) throw Error(reason);
    const s = slot(d);
    if (s) times.push(s.channel + " · " + localTime(s.at).replace("T", " "));
  }
  const time = new Date(now).toLocaleString("vi-VN");
  function task(agent: number, title: string, result: string): Task {
    return {
      agent,
      title: title + " · " + source.code + " · " + source.name,
      result,
      stage: "Đang làm",
      review: "Chờ duyệt",
      campaignId: campaign.id,
      time,
      id: crypto.randomUUID(),
    };
  }
  const jobs = [
    task(
      3,
      "Rà soát nội dung đa kênh",
      "Giữ nguyên " +
        source.format +
        " đã duyệt. Kiểm tra thông tin và chỉnh từng bản mới theo sản phẩm trước khi duyệt.",
    ),
    task(
      4,
      "Rà soát lịch tiếp thị",
      [
        "Giờ dự kiến trên thiết bị",
        ...times,
        "Chưa tạo lịch đăng. Kiểm tra điều kiện nhận hoa hồng.",
      ].join("\n"),
    ),
    task(
      5,
      "Chuẩn bị tư vấn bán hàng",
      "Kiểm tra giá, phân loại và liên kết mua hàng. Duyệt kịch bản tư vấn rồi thử trả lời trong phòng mô phỏng. Chưa gửi cho khách.",
    ),
  ];
  return {
    drafts: [...group, ...data.drafts.filter((d) => d.id !== source.id)],
    tasks: [
      ...jobs,
      ...data.tasks.map((t) =>
        assignedDraft(data, t) === source
          ? { ...t, campaignId: campaign.id }
          : t,
      ),
    ],
    agents: data.agents.map((a, i) => {
      const job = jobs.find((t) => t.agent === i);
      return job
        ? { ...a, history: [time + " · " + job.title, ...a.history] }
        : a;
    }),
  };
}
