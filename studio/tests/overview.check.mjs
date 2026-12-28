import test from "node:test";
import assert from "node:assert/strict";
import { recorded, queues } from "../lib/overview.ts";
import {
  officeMenu,
  officeGroups,
  officeParent,
  office,
} from "../lib/catalog.ts";

test("Đủ nhóm, không mất đường dẫn cũ và không lặp mục chính", () => {
  assert.deepEqual(
    officeGroups.map(([, keys]) => keys.length),
    [4, 7, 1, 3],
  );
  const ids = new Set(officeMenu.map(([id]) => id));
  assert.equal(ids.size, 15);
  for (const [key] of office) assert.ok(ids.has(officeParent(key)));
});

test("Sổ tháng phân biệt thiếu dữ liệu, lợi nhuận bằng 0 và thanh toán công nợ", () => {
  const day = "2026-12-15";
  const rows = [
    { day, kind: "payment", amount: "15" },
    { day: "2026-11-30", kind: "expense", amount: "1" },
  ];
  assert.deepEqual(recorded(rows, day), { revenue: null, profit: null });
  rows.push({ day, kind: "income", amount: "20" });
  assert.deepEqual(recorded(rows, day), { revenue: 20n, profit: null });
  rows.push({ day, kind: "expense", amount: "20" });
  assert.deepEqual(recorded(rows, day), { revenue: 20n, profit: 0n });
});

test("Hàng chờ đúng mã, loại tạm dừng, hoàn tất và kế hoạch chưa trình", () => {
  const t = { id: "a", stage: 1, title: "A", dossier: {}, other_leads: [] };
  const { running, pending } = queues([
    t,
    { ...t, paused: true },
    { ...t, stage: 4 },
    { ...t, id: "b", stage: 2, dossier: { strategy: {} } },
    {
      ...t,
      id: "c",
      stage: 3,
      quotes: [{ alias: "Khách thử", status: "pending" }],
    },
  ]);
  assert.equal(running.length, 3);
  assert.deepEqual(
    pending.map((row) => row.href),
    ["?m=director&id=a#task-review", "?m=director&id=c#quotes"],
  );
});
