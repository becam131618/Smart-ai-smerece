import { expect, test } from "vitest";
import { seed } from "./seed";
import { schema, teamBrief } from "./model";
import { planTeam, handoff } from "./handoff";
import { approveTeamDraft, breakEven } from "./teamNote";
import { replaceMissing } from "./teamWork";
import { teamPrompt } from "./teamPrompt";
const brief = {
  audience: "sinh viên ở trọ",
  highlight: "Vỏ màu trắng",
  budget: 100000,
};
async function setup() {
  let data = seed();
  data.products[0].feedCommission = 10;
  const plan = await planTeam(data.products[0]);
  data = schema.parse({
    ...data,
    ...handoff(data, plan, { type: "start", brief }),
  });
  for (let i = 0; i < 3; i++) {
    const next = await planTeam(data.products[0]);
    data = schema.parse(
      JSON.parse(
        JSON.stringify({
          ...data,
          ...handoff(data, next, { type: "approve", id: data.tasks[0].id }),
        }),
      ),
    );
  }
  return data;
}
test("Bàn giao vẫn dùng yêu cầu chung sau khi tải lại", async () => {
  const data = await setup();
  expect(data.teams[0].brief).toEqual(brief);
  expect(teamPrompt(data.teams[0], data.tasks[0], data.tasks, "")).toContain(
    brief.highlight,
  );
  expect(data.drafts).toHaveLength(2);
  for (const d of data.drafts) {
    expect(d.body).toContain(brief.highlight);
    expect(d.body).toContain(brief.audience);
    expect(d.approved).toBe(false);
  }
  const [missing] = data.drafts.splice(0, 1);
  const next = replaceMissing(data, data.teams[0], missing.id);
  expect(next.drafts[0].body).toContain(brief.highlight);
  expect(next.drafts[0].body).toContain(brief.audience);
  expect(data.orders).toHaveLength(0);
  expect(data.expenses).toHaveLength(0);
});
test("Tệp cũ không có yêu cầu chung vẫn đọc được, từ chối URL và chi phí sai", async () => {
  const data = await setup();
  delete data.teams[0].brief;
  expect(
    schema.parse(JSON.parse(JSON.stringify(data))).teams[0].brief,
  ).toBeUndefined();
  for (const patch of [
    { budget: -1 },
    { budget: 1.5 },
    { audience: "www.example.org" },
    { highlight: "https://example.org" },
  ])
    expect(teamBrief.safeParse({ ...brief, ...patch }).success).toBe(false);
});
test("Duyệt riêng một bài không duyệt nhiệm vụ hoặc lịch", async () => {
  const data = await setup();
  const team = data.teams[0];
  const id = team.drafts[0];
  const patch = approveTeamDraft(data, team, id, Date.now());
  expect(patch.drafts.map((d) => d.approved)).toEqual([true, false]);
  expect(data.tasks[0].review).toBe("Chờ duyệt");
  expect(data.posts).toEqual([]);
  expect(() =>
    approveTeamDraft(data, team, "ngoai-nhom", Date.now()),
  ).toThrow();
  data.products[0].price++;
  expect(() => approveTeamDraft(data, team, id, Date.now())).toThrow();
});
test("Điểm hòa vốn làm tròn lên và không dùng ưu đãi hết hạn", () => {
  const p = { ...seed().products[0], price: 290000, feedCommission: 12 };
  expect(breakEven(p, 100000, 10)).toContain("3 đơn");
  expect(breakEven(p, 0, 10)).toBe("");
  expect(breakEven({ ...p, feedCommission: 0 }, 1000, 10)).not.toContain(
    " đơn",
  );
  expect(
    breakEven(
      { ...p, shopeeInfo: { source: "Tệp Shopee", checked: 1, ends: 10 } },
      1000,
      10,
    ),
  ).not.toContain(" đơn");
});
