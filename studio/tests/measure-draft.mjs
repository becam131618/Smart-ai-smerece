// Diagnostic only. No database, network, model or worker rights.
import { perform } from "../lib/execution.ts";
import assert from "node:assert/strict";
const input = {
  source: "Mẫu thử nội bộ",
  asOf: "2026-06-05",
  mode: "Bán hàng",
  audience: "Sinh viên",
  orders: 10,
  ads: 16000,
  products: Array.from({ length: 5 }, (_, i) => ({
    name: "Bút " + i,
    supplier: "Nhà cung cấp " + i,
    price: 100000,
    rate: 5,
    cost: 60000,
    other: 2000,
  })),
  observations: Array(31).fill(2),
};
const samples = [];
const before = process.memoryUsage().rss;
const cpu = process.cpuUsage();
const start = performance.now();
const pending = new Promise((resolve) =>
  setImmediate(() => resolve(performance.now() - start)),
);
for (let i = 0; i < 100; i++) {
  const t = performance.now();
  const { result } = await perform({
    kind: "analysis",
    staff: 2,
    input,
    previous: null,
    origin: "fixture",
    mode: input.mode,
  });
  samples.push(performance.now() - t);
  assert.match(result.text, /314000/);
}
const wall = performance.now() - start,
  used = process.cpuUsage(cpu);
samples.sort((a, b) => a - b);
console.log({
  wallMs: wall,
  medianMs: samples[49],
  maxMs: samples[99],
  cpuMs: (used.user + used.system) / 1000,
  rssStart: before,
  rssEnd: process.memoryUsage().rss,
  immediateDelayMs: await pending,
});
