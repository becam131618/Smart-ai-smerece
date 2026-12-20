import { trackPlan } from "./campaignBudget";
import { performanceNote } from "./performance";
import { teamNote } from "./teamNote";
import { compose } from "./content";
import { teamBrief, type TeamBrief } from "./model";
import { validTeamText } from "./teamPrompt";
import { matches, teamWork, teamSummary } from "./teamWork";
import { localDirector, type Plan } from "./director";
import {
  teamProduct,
  type Data,
  type Product,
  type Task,
  type Team,
} from "./model";

export function planTeam(p: Product) {
  return localDirector.plan(
    "Lập chiến dịch Facebook và TikTok cho sản phẩm này",
    [p],
    p.code,
  );
}
export function teamDrafts(plan: Plan, brief?: TeamBrief) {
  return brief
    ? plan.drafts.map((d) =>
        compose(plan.product, d.format, brief.highlight, brief.audience),
      )
    : plan.drafts;
}
export function teamForTask(data: Data, id: string) {
  return data.teams.find((team) => team.tasks.includes(id))?.product.code;
}
export function teamState(data: Data, team: Team) {
  const latest = data.tasks.find((t) => t.id === team.tasks.at(-1))!;
  const product = data.products.find((p) => p.code === team.product.code);
  const complete = latest.review === "Đã duyệt";
  const stale = !matches(team, product);
  const approved = complete ? 7 : latest.agent;
  const label = stale
    ? "Sản phẩm đã thay đổi"
    : complete
      ? "Đã duyệt 7 kết quả"
      : latest.review === "Từ chối"
        ? "Cần sửa"
        : "Chờ duyệt";
  return { latest, complete, approved, stale, label };
}

type Action =
  | { type: "start"; brief?: TeamBrief }
  | { type: "approve"; id: string }
  | { type: "reject" | "revise" | "suggest"; id: string; text: string };

export function handoff(data: Data, plan: Plan, action: Action): Partial<Data> {
  const code = plan.product.code;
  const before = data.teams.find((t) => t.product.code === code);
  const brief =
    action.type === "start" && action.brief
      ? teamBrief.parse(action.brief)
      : undefined;
  const team: Team = before ?? {
    ...(brief ? { brief } : {}),
    product: teamProduct.parse(plan.product),
    tasks: [],
    drafts: [],
  };
  if (
    !matches(
      team,
      data.products.find((p) => p.code === code),
    ) ||
    !matches(team, plan.product)
  )
    throw Error(
      "Thông tin kho đã đổi. Kiểm tra lại sản phẩm trước khi giao việc.",
    );
  const time = new Date().toLocaleString("vi-VN");
  let tasks = data.tasks,
    drafts = data.drafts,
    agents = data.agents;
  function log(agent: number, message: string) {
    agents = agents.map((a, i) =>
      i === agent
        ? {
            ...a,
            history: [time + " · " + code + " · " + message, ...a.history],
          }
        : a,
    );
  }
  let next = { ...team };
  let advance = action.type === "start";
  if (action.type === "start") {
    if (before) throw Error("Sản phẩm đã có quy trình.");
  } else {
    if (!before) throw Error("Không tìm thấy quy trình.");
    const { latest, complete } = teamState(data, team);
    if (complete || latest.id !== action.id)
      throw Error("Bước này đã kết thúc.");
    if (!agents[latest.agent].active) throw Error("Nhân viên đang tạm dừng.");
    const task = { ...latest, time };
    const rejected = latest.review === "Từ chối";
    if (action.type === "approve") {
      if (rejected) throw Error("Cần sửa kết quả trước khi duyệt.");
      task.review = "Đã duyệt";
      task.stage = "Hoàn thành";
      advance = latest.agent < 6;
      log(task.agent, "Đã duyệt · " + task.result);
    } else {
      const text = action.text.trim();
      if (!text) throw Error("Vui lòng điền nội dung.");
      if (action.type === "suggest") {
        if (text === task.result.trim()) throw Error("Kết quả chưa thay đổi.");
        if (!validTeamText(text)) throw Error("Kết quả không hợp lệ.");
        task.result = text;
        task.review = "Chờ duyệt";
        log(task.agent, "Đề xuất qua trợ lý · " + text);
      } else if (action.type === "reject") {
        if (rejected) throw Error("Đã yêu cầu sửa.");
        next.feedback = text;
        task.review = "Từ chối";
        log(task.agent, "Yêu cầu sửa · " + text);
      } else {
        if (!rejected || text === latest.result.trim())
          throw Error("Hãy sửa kết quả theo yêu cầu trước khi trình lại.");
        task.result = text;
        task.review = "Chờ duyệt";
        log(task.agent, "Đã trình lại · " + text);
      }
    }
    tasks = tasks.map((t) => (t.id === task.id ? task : t));
  }
  if (advance) {
    const index = team.tasks.length;
    const step = plan.steps[index];
    if (!step || step.agent !== index || plan.steps.length !== 7)
      throw Error("Thiếu bước bàn giao.");
    if (!agents[index].active)
      throw Error(
        agents[index].name +
          " đang tạm dừng. Bật lại trong Văn phòng AI để tiếp tục.",
      );
    const work =
      (index === 4 || index === 6) && teamWork(data, team, Date.now());
    const result =
      step.result +
      teamNote(index, team.product, team.brief, Date.now()) +
      (index === 6
        ? performanceNote(data.orders, plan.product, Date.now(), data.products)
        : "");
    const task: Task = {
      ...step,
      result: work ? result + "\nKhi nhận việc · " + teamSummary(work) : result,
      time,
      id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
      stage: "Đang làm",
      review: "Chờ duyệt",
    };
    tasks = [task, ...tasks];
    next = { ...next, tasks: [...team.tasks, task.id], feedback: undefined };
    log(index, "Nhận việc · " + step.title + " · " + task.result);
    if (index === 3) {
      const batch = teamDrafts(plan, team.brief);
      drafts = [...batch, ...drafts];
      next.drafts = batch.map((d) => d.id);
    }
  }
  return {
    agents,
    drafts,
    tasks,
    ...(brief?.campaignCode
      ? trackPlan(
          data,
          plan.product,
          next.tasks[0],
          brief.campaignCode,
          brief.budget,
        )
      : {}),
    teams: [next, ...data.teams.filter((t) => t !== before)],
  };
}

export function stopTeam(data: Data, team: Team): Partial<Data> {
  const { latest, complete } = teamState(data, team);
  const time = new Date().toLocaleString("vi-VN");
  return {
    teams: data.teams.filter((t) => t !== team),
    tasks: complete ? data.tasks : data.tasks.filter((t) => t.id !== latest.id),
    agents: data.agents.map((a, i) =>
      i === latest.agent
        ? {
            ...a,
            history: [
              time + " · " + team.product.code + " · Đóng quy trình",
              ...a.history,
            ],
          }
        : a,
    ),
  };
}
