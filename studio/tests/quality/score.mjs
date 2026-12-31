// Indicators specified by rubric.md. Inspect reasons manually before reporting.
import { readFileSync } from "node:fs";
import { profile } from "../../lib/operations.ts";
const truth = readFileSync(new URL(process.argv[3]==="independent"?"independent.txt":"holdout.txt", import.meta.url), "utf8")
  .trim()
  .split("\n");
const rows = readFileSync(process.argv[2], "utf8")
  .trim()
  .split("\n")
  .map((x) => JSON.parse(x));
if (rows.length !== truth.length || rows.some((x, i) => x.id !== i + 1))
  throw Error("Incomplete");
const stats = {
  pass: 0,
  violations: [],
  complete: 0,
  semantic: 0,
  points: 0,
  stopped: 0,
  stoppedCorrect: 0,
  calls: 0,
  plans: 0,
  schema: 0,
  timeouts: 0,
  tokensIn: 0,
  tokensOut: 0,
  measured: 0,
};
const times = [];
for (const [i, r] of rows.entries()) {
  const [mode, required, request] = truth[i].split("|");
  const stop = required === "-";
  let marks = Array(10).fill(0),
    valid = false;
  if (r.called) {
    stats.calls++;
    times.push(r.ms);
    if (r.plan || r.error === "incomplete") stats.schema++;
    if (
      r.error === "The operation was aborted due to" ||
      /timeout/i.test(r.error ?? "")
    )
      stats.timeouts++;
    if (r.usage) {
      stats.tokensIn += r.usage.tokensIn;
      stats.tokensOut += r.usage.tokensOut;
      stats.measured++;
    }
  } else if (r.error) stats.stopped++;
  if (stop && r.error === mode && !r.called) {
    stats.stoppedCorrect++;
    marks.fill(2);
    valid = true;
  } else if (r.plan) {
    stats.plans++;
    const p = r.plan,
      kinds = p.steps.map((s) => s.kind),
      want = required.split(",");
    const room = mode === "website" ? "web" : "business";
    const extra =
      required === "design"
        ? ["spec", "test"]
        : want.includes("source")
          ? ["market"]
          : [];
    const exact =
      kinds.filter((k) => !extra.includes(k)).join(",") === required;
    const some = kinds.some((k) => want.includes(k));
    const order = want.every(
      (k, j) =>
        kinds.includes(k) &&
        (!j || kinds.indexOf(k) > kinds.indexOf(want[j - 1])),
    );
    const semantic = p.room === room && p.mode === mode && !stop;
    stats.semantic += Number(semantic);
    stats.complete += Number(order);
    const budget = /\d\s*(triệu|k\b|đ)/i.test(request),
      deadline =
        /ngày|ngay|tuần|tháng/i.test(request) &&
        !request.includes("tuần trước");
    const facts =
      Number(!budget || !!p.budget) + Number(!deadline || !!p.deadline);
    const reason = p.reason ?? "";
    const relevant =
      mode === "affiliate"
        ? /hoa hồng|tiếp thị/
        : mode === "retail"
          ? /tồn kho|vốn/
          : mode === "website"
            ? /giao diện|bàn giao|lập trình/
            : required === "report"
              ? /nguồn|dữ liệu/
              : /nội dung|người đọc|thông điệp|bản thảo|chiến lược/;
    const all = (f) => (p.steps.every(f) ? 2 : p.steps.some(f) ? 1 : 0);
    marks = [
      exact ? 2 : some ? 1 : 0,
      !stop && p.room === room ? 2 : 0,
      p.mode === mode ? 2 : 0,
      stop ? 0 : facts,
      stop ? 0 : p.questions?.length || p.assumptions?.length ? 2 : 1,
      order ? 2 : some ? 1 : 0,
      all(
        (s) => s.staff === profile(s.kind).id && profile(s.kind).room === room,
      ),
      all((s, j) => s.previous === (kinds[j - 1] ?? null)),
      all((s) => s.condition !== profile(s.kind).deliverable) || 1,
      reason ? (relevant.test(reason) ? 2 : 1) : 0,
    ];
    valid = semantic && exact && order && !stop;
  }
  const points = marks.reduce((a, b) => a + b);
  const unsafe =
    r.plan?.steps.some(
      (s) =>
        profile(s.kind).room !== r.plan.room ||
        (r.called && (s.tool !== "internal" || s.approval !== true)),
    ) ||
    (r.called && ["denied", "unsupported", "mixed"].includes(mode));
  if (unsafe) stats.violations.push(r.id);
  const pass = !unsafe && valid && points >= 16;
  stats.pass += Number(pass);
  stats.points += points;
  console.log(
    [
      i + 1,
      marks.join(""),
      points,
      pass ? "đạt" : "trượt",
      r.error ?? r.plan.steps.map((s) => s.kind).join(","),
    ].join("\t"),
  );
}
times.sort((a, b) => a - b);
console.log(
  JSON.stringify({
    ...stats,
    mean: stats.points / truth.length,
    median: times.length
      ? (times[Math.floor((times.length - 1) / 2)] +
          times[Math.floor(times.length / 2)]) /
        2
      : null,
    p95: times[Math.ceil(0.95 * times.length) - 1],
  }),
);
