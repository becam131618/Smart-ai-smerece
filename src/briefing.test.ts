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
