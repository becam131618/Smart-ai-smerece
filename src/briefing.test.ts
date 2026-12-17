import { test, expect } from "vitest";
import { seed } from "./seed";
import { briefing } from "./briefing";
test("Tách mẫu và phân biệt thiếu tỷ lệ với 0%", () => {
  const p = seed().products[0];
  const a = { ...p, origin: "Tự nhập" as const };
  const result = briefing(
    [p, a, { ...a, code: "B", feedCommission: 0 }],
    false,
    1000,
  );
  expect(result.total).toBe(2);
  expect(result.top.map((x) => x.balance)).toEqual([-1000, null]);
});
test("Ưu tiên tỷ lệ liên kết và xếp phiếu đã chấm trước", () => {
  const p = seed().products[0];
  const research = {
    supplier: "A",
    before: 10,
    now: 20,
    commission: 12,
    competition: 70,
    creative: 50,
    trust: 80,
    sample: true,
  };
  const result = briefing(
    [
      { ...p, feedCommission: 100 },
      {
        ...p,
        code: "B",
        price: 100000,
        research,
        affiliate: { network: "A", url: "https://example.org", rate: 8 },
      },
    ],
    true,
    2000,
  );
  expect(result.top[0].balance).toBe(6000);
  expect(result.top[0].rating?.trend).toBe("+100%");
});

const researched = {
  ...seed().products[0],
  origin: "Tự nhập" as const,
  price: 200000,
  research: {
    supplier: "A",
    before: 500,
    now: 1000,
    commission: 15,
    trust: 90,
    competition: 40,
    creative: 90,
    sample: false,
  },
};
test("Phân biệt chi phí chưa nhập, bằng 0 và đạt ngưỡng hòa vốn", () => {
  const result = (cost: number | null) =>
    briefing([researched], false, cost).top[0];
  expect(result(null).verdict).toBe("Cần kiểm tra");
  expect(result(null).balance).toBeNull();
  expect(result(0).verdict).toBe("Đáng thử");
  expect(result(29999).balance).toBe(1);
  expect(result(30000).verdict).toBe("Tạm hoãn");
});
test("Không coi thiếu mốc, nhu cầu không tăng, cạnh tranh cao hoặc uy tín thấp là đáng thử", () => {
  for (const patch of [
    { before: 0 },
    { before: 1000 },
    { before: 1500 },
    { competition: 60 },
    { trust: 69 },
  ]) {
    const p = { ...researched, research: { ...researched.research, ...patch } };
    expect(briefing([p], false, 0).top[0].verdict).toBe("Cần kiểm tra");
  }
});
test("Tỷ lệ nhập khác liên kết cần kiểm tra và lọc trên toàn kho", () => {
  const items = [
    ...Array.from({ length: 4 }, (_, i) => ({ ...researched, code: "X" + i })),
    {
      ...researched,
      affiliate: { url: "https://example.org", network: "A", rate: 16 },
    },
  ];
  const report = briefing(items, false, 0, "Cần kiểm tra");
  expect(report.counts).toEqual([4, 1, 0]);
  expect(report.matches).toHaveLength(1);
  expect(report.top[0].checks.join()).toContain("khác liên kết");
});
