import { due, today } from "./business";
import { interestOf } from "./consulting";
import { compose, current } from "./content";
import { consultation } from "./distribution";
import { teamProduct, type Data, type Product, type Team } from "./model";
import { currentPost, state } from "./schedule";

export function matches(team: Team, p?: Product) {
  return (
    !!p && JSON.stringify(teamProduct.parse(p)) === JSON.stringify(team.product)
  );
}

// These slots follow the order of drafts created by planTeam.
const formats = ["Bài Facebook", "Kịch bản TikTok"] as const;
export function teamWork(data: Data, team: Team, now: number) {
  const p = data.products.find((x) => x.code === team.product.code);
  if (!p || !matches(team, p)) return;
  const day = today(now);
  const clients = data.customers
    .filter(
      (c) =>
        c.phase !== "Ngừng chăm sóc" &&
        (c.interest.trim().toUpperCase() === p.code ||
          c.interest === interestOf(p)),
    )
    .sort((a, b) => (a.follow || "z").localeCompare(b.follow || "z"));
  const appointments = clients.filter((c) => due(c, day));
  const slots = team.drafts.map((id, i) => {
    const format = formats[i];
    const draft = data.drafts.find(
      (d) => d.id === id && d.format === format && current(d, p),
    );
    return { id, format, draft };
  });
  const posts = data.posts
    .filter(
      (post) =>
        post.source.code === p.code &&
        slots.some(
          (s) => s.id === post.source.id && s.format === post.source.format,
        ),
    )
    .sort((a, b) => a.at - b.at);
  const approved = slots.flatMap((s) => (s.draft?.approved ? [s.draft] : []));
  const planned = posts.filter(
    (post) => currentPost(data, post) && post.approved,
  );
  const pending = posts.filter((post) => post.completed === undefined);
  const blocked = pending.find(
    (post) => state(data, post, now) === "Cần kiểm tra nguồn",
  );
  const ready = pending.find((post) => state(data, post, now) === "Đến hạn");
  const unreviewed = slots.find((s) => s.draft && !s.draft.approved);
  const missing = slots.find((s) => !s.draft);
  const invalid = pending.find((post) => !currentPost(data, post));
  const review = pending.find(
    (post) => !post.approved && currentPost(data, post),
  );
  const unscheduled = approved.find(
    (d) => !planned.some((post) => post.source.id === d.id),
  );
  function nextAction() {
    if (appointments.length)
      return {
        type: "care",
        label: "Tiếp tục tư vấn",
        detail: appointments.length + " khách đến hẹn",
        id: appointments[0].id,
      } as const;
    if (blocked)
      return {
        type: "post",
        label: "Kiểm tra nguồn trước khi đăng",
        detail: blocked.channel,
        id: blocked.id,
      } as const;
    if (ready)
      return {
        type: "post",
        label: "Xem lịch đến hạn",
        detail: ready.channel,
        id: ready.id,
      } as const;
    if (
      invalid &&
      !slots.some((s) => s.draft?.id === invalid.source.id && !s.draft.approved)
    )
      return {
        type: "post",
        label: "Kiểm tra lịch cũ",
        detail: invalid.channel + " · Cần lập lại",
        id: invalid.id,
      } as const;
    if (review)
      return {
        type: "post",
        label: "Xem lịch chờ duyệt",
        detail: review.channel,
        id: review.id,
      } as const;
    if (unreviewed)
      return {
        type: "draft",
        label: "Kiểm tra nội dung",
        detail: unreviewed.format,
        id: unreviewed.id,
      } as const;
    if (missing)
      return {
        type: "replace",
        label: "Tạo bản nháp mới",
        detail: missing.format + " · Thiếu bản phù hợp",
        id: missing.id,
      } as const;
    if (unscheduled)
      return {
        type: "plan",
        label: "Đặt lịch cho bài",
        detail: unscheduled.format,
        id: unscheduled.id,
        draft: unscheduled,
      } as const;
    if (approved.length)
      return {
        type: "chat",
        label: "Thử tư vấn",
        detail: approved[0].format,
        id: approved[0].id,
      } as const;
  }
  return {
    slots,
    approved,
    planned,
    clients,
    appointments,
    day,
    next: nextAction(),
  };
}
export type Work = NonNullable<ReturnType<typeof teamWork>>;

export function replaceMissing(data: Data, team: Team, id: string) {
  const slot = teamWork(data, team, Date.now())?.slots.find((s) => s.id === id);
  if (
    !data.teams.includes(team) ||
    !slot ||
    slot.draft ||
    !data.agents[3].active
  )
    throw Error(
      "Kiểm tra quy trình, bản nháp và trạng thái nhân viên nội dung.",
    );
  const draft = compose(
    team.product,
    slot.format,
    team.brief?.highlight ?? "",
    team.brief?.audience ?? "",
  );
  const event =
    new Date().toLocaleString("vi-VN") +
    " · " +
    draft.code +
    " · Tạo lại " +
    draft.format;
  return {
    drafts: [draft, ...data.drafts],
    teams: data.teams.map((t) =>
      t === team
        ? {
            ...team,
            drafts: t.drafts.map((old) => (old === id ? draft.id : old)),
          }
        : t,
    ),
    agents: data.agents.map((a, i) =>
      i === 3 ? { ...a, history: [event, ...a.history] } : a,
    ),
  };
}

// Only use sales copy explicitly approved for the team that owns this article.
export function salesBrief(data: Data, id: string) {
  const article = consultation(data, id);
  if (!article) return;
  const team = data.teams.find(
    (t) => t.drafts.includes(id) && matches(t, article.product),
  );
  const task = data.tasks.find((t) => t.id === team?.tasks[5]);
  if (
    task?.agent !== 5 ||
    task.review !== "Đã duyệt" ||
    task.stage !== "Hoàn thành"
  )
    return;
  return { name: data.agents[5].name, text: task.result };
}

export function teamSummary(work: Work) {
  return (
    work.approved.length +
    "/" +
    work.slots.length +
    " bài đã duyệt · " +
    work.planned.length +
    " lịch hợp lệ đã duyệt · " +
    work.clients.length +
    " hồ sơ quan tâm · " +
    work.appointments.length +
    " đến hẹn."
  );
}
