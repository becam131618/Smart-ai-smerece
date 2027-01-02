"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withInference, transaction } from "./db";
import { manages } from "./permissions";
import { modelId, perform, tool, validateInput, type Job } from "./execution";
import { readHandoff } from "./capabilities";

export async function executeDraft(form: FormData) {
  const goal = z.uuid().parse(form.get("goal")),
    scope = z.uuid().parse(form.get("scope"));
  const version = z.coerce
    .number()
    .int()
    .nonnegative()
    .parse(form.get("version"));
  const command = z
    .enum(["run", "generate", "auto", "off"])
    .parse(form.get("execute"));
  const ticket = randomUUID();
  const ai = command === "generate";
  let status = "saved";
  const call = (op: string, result?: object) =>
    transaction(async (db, user) => {
      if (
        !user ||
        !manages(user) ||
        user.office_id !== scope ||
        !user.permissions.includes("tools.use")
      )
        throw Error("denied");
      if (command === "off") {
        await db.query("select studio.set_auto($1,$2,$3,false,null,null)", [
          scope,
          goal,
          version,
        ]);
        return;
      }
      const {
        rows: [row],
      } = await db.query(
        "select position,steps->position as step from studio.objectives where id=$1 and version=$2 and office_id=$3",
        [goal, result ? version + 1 : version, scope],
      );
      if (!row) throw Error("stale");
      const entry = tool(row.step.kind, ai);
      if (
        !entry ||
        entry.staff !== row.step.staff ||
        !entry.permissions.every((p) => user.permissions.includes(p)) ||
        !entry.available
      )
        throw Error("denied");
      let data = result;
      if (!data) {
        if (row.position)
          readHandoff(row.step.input, goal, scope, row.step.depends);
        const raw = String(form.get("payload") ?? "");
        if (Buffer.byteLength(raw) > entry.inputBytes) throw Error("invalid");
        data = {
          model: ai ? modelId : null,
          origin: z
            .enum(["fixture", "user"])
            .parse(form.get("origin") ?? "user"),
          input: row.position
            ? null
            : validateInput(row.step.kind, JSON.parse(raw)),
        };
      }
      if (command === "auto") {
        await db.query("select studio.set_auto($1,$2,$3,true,$4,$5)", [
          scope,
          goal,
          version,
          Reflect.get(data, "input"),
          Reflect.get(data, "origin"),
        ]);
        return;
      }
      return (
        await db.query(
          "select studio.execute_step($1,$2,$3,$4,$5,$6) as value",
          [scope, goal, result ? version + 1 : version, ticket, op, data],
        )
      ).rows[0].value;
    });
  try {
    const job: Job = await call(command);
    if (command === "run" || command === "generate") {
      const controller = new AbortController();
      let polling = false;
      const timer = ai
        ? setInterval(async () => {
            if (polling) return;
            polling = true;
            try {
              const active = await transaction(
                async (db, user) =>
                  user?.office_id === scope &&
                  (
                    await db.query(
                      "select 1 from studio.execution_runs where id=$1 and status='running'",
                      [ticket],
                    )
                  ).rowCount === 1,
              );
              if (!active) controller.abort();
            } catch {
              controller.abort();
            } finally {
              polling = false;
            }
          }, 1500)
        : undefined;
      try {
        const output = ai ? await withInference(()=>perform(job,true,controller.signal)) : await perform(job);
        const state = await call("error" in output ? "fail" : "finish", output);
        if (state !== "review") status = "work-failed";
      } catch (e) {
        const error =
          e instanceof Error && e.name === "TimeoutError"
            ? "timeout"
            : e instanceof Error && e.message === "missing"
              ? "missing"
              : ai
                ? "offline"
                : "invalid";
        await call("fail", { error });
        status = "work-failed";
      } finally {
        clearInterval(timer);
      }
    }
  } catch (e) {
    status =
      e instanceof Error && e.message === "stale"
        ? "stale"
        : e instanceof Error && e.message === "quota"
          ? "work-quota"
          : e instanceof Error && e.message === "missing"
            ? "work-missing"
            : "invalid";
  }
  revalidatePath("/office", "layout");
  redirect("/office?m=director&status=" + status + "#goal-" + goal);
}
