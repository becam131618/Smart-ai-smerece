import { cases } from "./goals.mjs";
// Manual evaluation, synthetic goals only. No bearer tokens, database or custom URL.
import { adapter, inspect } from "../lib/planner.ts";
import { classify } from "../lib/operations.ts";
import { localModel } from "../lib/drafting.ts";
const model = localModel();
if (!model || process.env.EVALUATE_LOCAL !== "yes")
  throw Error("Cần xác nhận lab và OLLAMA_MODEL");
for (const [i, request] of cases.entries()) {
  let rules = null;
  try {
    rules = classify(request, "");
  } catch {
    rules = "clarify";
  }
  const start = Date.now();
  try {
    const source = { request };
    inspect(source);
    const result = await adapter()(source, model);
    console.log(
      JSON.stringify({
        i: i + 1,
        rules,
        model,
        room: result.plan.room,
        mode: result.plan.mode,
        steps: result.plan.steps.map((s) => s.kind),
        reason: result.plan.reason,
        usage: result.usage,
      }),
    );
  } catch (e) {
    console.log(
      JSON.stringify({
        i: i + 1,
        rules,
        error: [
          "clarify",
          "budget",
          "mixed",
          "denied",
          "unsupported",
          "timeout",
          "absent",
          "offline",
          "invalid",
        ].includes(e.message)
          ? e.message
          : e.name,
        ms: Date.now() - start,
      }),
    );
  }
}
