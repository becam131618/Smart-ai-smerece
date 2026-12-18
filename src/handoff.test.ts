import { expect, test } from "vitest";
import { handoff, planTeam, stopTeam, teamForTask, teamState } from "./handoff";
import { schema, type Data } from "./model";
import { seed } from "./seed";
import { daily } from "./daily";

function patch(data: Data, changes: Partial<Data>) {
  return schema.parse(JSON.parse(JSON.stringify({ ...data, ...changes })));
}
async function start() {
  const data = seed();
  const p = data.products[0];
  p.weeklySales = { end: "2026-02-10", previous: 20, current: 35 };
  const plan = await planTeam(p);
  return { plan, data: patch(data, handoff(data, plan, { type: "start" })) };
}
test("Chỉ một việc chờ, qua đủ bảy vai trò và không duyệt bài tự động", async () => {
  const { data: initial, plan } = await start();
  let data = initial;
  const count = seed().tasks.length;
  expect(() => handoff(data, plan, { type: "start" })).toThrow();
  for (let i = 0; i < 7; i++) {
    const { latest, approved } = teamState(data, data.teams[0]);
    expect(approved).toBe(i);
    expect(latest.agent).toBe(i);
    expect(teamForTask(data, latest.id)).toBe("SP001");
    expect(data.tasks).toHaveLength(count + i + 1);
    expect(
      daily(data, Date.now())[3].filter((t) =>
        data.teams[0].tasks.includes(t.id),
      ),
    ).toHaveLength(1);
    if (i === 1) expect(latest.result).toContain("20 → 35");
    expect(data.drafts).toHaveLength(i < 3 ? 0 : 2);
    const action = { type: "approve", id: latest.id } as const;
    data = patch(data, handoff(data, plan, action));
    expect(() => handoff(data, plan, action)).toThrow();
  }
  expect(teamState(data, data.teams[0]).complete).toBe(true);
  expect(data.drafts.map((d) => d.id)).toEqual(data.teams[0].drafts);
  expect(data.drafts.every((d) => !d.approved)).toBe(true);
  expect(data.agents.every((a) => a.history.length === 2)).toBe(true);
  expect(data.posts).toHaveLength(0);
  expect(data.orders).toHaveLength(0);
});
test("Trả lại, sửa rồi mới được duyệt đúng bước", async () => {
  const { data: initial, plan } = await start();
  let data = initial;
  const { id, result } = data.tasks[0];
  data = patch(
    data,
    handoff(data, plan, { type: "reject", id, text: "Xác minh lại" }),
  );
  expect(() => handoff(data, plan, { type: "approve", id })).toThrow();
  expect(() =>
    handoff(data, plan, { type: "revise", id, text: result }),
  ).toThrow();
  data = patch(
    data,
    handoff(data, plan, { type: "revise", id, text: "Kết quả đã sửa" }),
  );
  expect(data.tasks[0].review).toEqual("Chờ duyệt");
  data = patch(data, handoff(data, plan, { type: "approve", id }));
  expect(data.tasks[1].result).toBe("Kết quả đã sửa");
  expect(data.agents[0].history.join()).toContain("Xác minh lại");
  expect(data.teams[0].feedback).toBeUndefined();
});
test("Dừng khi nhân viên nghỉ hoặc sản phẩm đổi, không làm hỏng dữ liệu cũ", async () => {
  const { data, plan } = await start();
  const action = { type: "approve", id: data.tasks[0].id } as const;
  data.agents[1].active = false;
  expect(() => handoff(data, plan, action)).toThrow(/tạm dừng/);
  data.agents[1].active = true;
  data.products[0].price++;
  expect(teamState(data, data.teams[0]).stale).toBe(true);
  expect(() => handoff(data, plan, action)).toThrow(/kho/);
  expect(data.tasks[0].review).toBe("Chờ duyệt");
  expect(
    schema.safeParse({ ...data, tasks: data.tasks.slice(1) }).success,
  ).toBe(false);
  expect(patch(data, stopTeam(data, data.teams[0])).teams).toEqual([]);
  expect(schema.parse({ ...seed(), teams: undefined }).teams).toEqual([]);
});
