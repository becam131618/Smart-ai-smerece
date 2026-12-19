import { purchase, type Data, type Team } from "./model";
import { teamState } from "./handoff";
import { teamWork } from "./teamWork";
import { orderIndex } from "./orderIdentity";

export function productFlow(data: Data, team: Team, now: number) {
  const state = teamState(data, team);
  const work = teamWork(data, team, now);
  const next = work?.next;
  const code = team.product.code;
  const board = { page: 1, code, id: undefined };
  const owner = data.agents[state.latest.agent];
  if (state.stale)
    return {
      state,
      work,
      destination: board,
      action: "Kiểm tra phân công",
      detail: "Sản phẩm đã đổi hoặc không còn trong kho",
    };
  if (!state.complete || !next)
    return {
      state,
      work,
      destination: board,
      action: "Mở phân công",
      detail: state.complete
        ? state.label
        : owner.name +
          " · " +
          state.label +
          (!owner.active ? " · Đang tạm dừng" : ""),
    };
  if (next.type === "chat" && purchase(team.product, now).expired)
    return {
      state,
      work,
      destination: board,
      action: "Kiểm tra phân công",
      detail: "Ưu đãi đã hết hạn. Kiểm tra lại liên kết.",
    };
  const destination =
    next.type === "care"
      ? { page: 7, code: next.id, id: undefined }
      : next.type === "draft" || next.type === "chat" || next.type === "post"
        ? {
            page: next.type === "draft" ? 4 : next.type === "post" ? 6 : 7,
            id: next.id,
            code: undefined,
          }
        : board;
  return {
    state,
    work,
    destination,
    action: destination === board ? "Mở phân công" : next.label,
    detail: next.label + " · " + next.detail,
  };
}
export function scopedOrders(data: Data, code: string) {
  const index = orderIndex(data.products);
  return data.orders.filter((o) => index.find(o)?.code === code);
}
