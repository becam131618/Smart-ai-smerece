// Lab only. Inputs are synthetic. Never send expectations to the adapter.
import { readFileSync, mkdtempSync, symlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
const [version, set, model = "qwen2.5:0.5b"] = process.argv.slice(2);
if (
  !["qwen2.5:0.5b","qwen2.5:1.5b"].includes(model) ||
  process.env.EVALUATE_LOCAL !== "yes" ||
  !["A", "B", "C"].includes(version) ||
  !["holdout", "develop", "independent"].includes(set)
)
  throw Error("Chỉ chạy trong lab");
const here = fileURLToPath(new URL(".", import.meta.url));
for (const row of readFileSync(join(here, "SHA256SUMS"), "utf8")
  .trim()
  .split("\n")) {
  const [digest, name] = row.split("  ");
  if (
    createHash("sha256")
      .update(readFileSync(join(here, name)))
      .digest("hex") !== digest
  )
    throw Error("Sai tập đã khóa");
}
let dir = join(here, "../../lib");
if (version !== "C") {
  const tmp = mkdtempSync(join(tmpdir(), "base-"));
  execFileSync("tar", ["-xf", "-", "-C", tmp], {
    input: execFileSync(
      "git",
      ["archive", "0c9ca24db85f56c24e6befcf39e5a0600c179368:studio", "lib"],
      { maxBuffer: 10000000 },
    ),
  });
  symlinkSync(join(here, "../../node_modules"), join(tmp, "node_modules"));
  dir = join(tmp, "lib");
}
const { adapter, inspect } = await import(join(dir, "planner.ts"));
const { classify, lanes, profile } = await import(join(dir, "operations.ts"));
const lines = readFileSync(join(here, set + ".txt"), "utf8")
  .trim()
  .split("\n");
for (const [i, line] of lines.entries()) {
  const request = line.split("|")[2],
    start = performance.now();
  const row = { id: i + 1, version, called: false };
  try {
    if (version === "A") {
      const room = classify(request, "");
      row.plan = {
        room,
        mode: /\baffiliate\b/i.test(request)
          ? "affiliate"
          : room === "web"
            ? "website"
            : "unknown",
        steps: lanes[room].map((kind, j) => ({
          kind,
          staff: profile(kind).id,
          condition: profile(kind).deliverable,
          previous: lanes[room][j - 1] ?? null,
        })),
      };
    } else {
      inspect({ request });
      row.called = true;
      const { plan, usage } = await adapter(fetch, version === "C")(
        { request },
        model,
      );
      row.plan = plan;
      row.usage = usage;
    }
  } catch (e) {
    row.error = e.name === "ZodError" ? "schema" : e.message.slice(0, 32);
    row.usage = e.usage ?? null;
    row.candidate = e.candidate;
  }
  row.ms = Math.round(performance.now() - start);
  console.log(JSON.stringify(row));
}
