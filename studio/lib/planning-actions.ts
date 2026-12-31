"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { withInference, transaction } from "./db";
import { localModel } from "./drafting";
import { manages } from "./permissions";
import { adapter, inspect, notices, type Source, type Reason } from "./planner";

export async function planningAction(form: FormData) {
  const uuid = (name: string) => z.uuid().parse(form.get(name));
  const goal = uuid("goal"),
    scope = uuid("scope"),
    ticket = uuid("ticket");
  const version = z.coerce
    .number()
    .int()
    .nonnegative()
    .parse(form.get("version"));
  const command = z
    .enum(["begin", "cancel", "apply", "clarify", "analyze"])
    .parse(form.get("planning"));
  let status: string = "saved";
  const call = (op: string, payload: unknown = {}) =>
    transaction(async (db, user) => {
      if (
        !user ||
        !manages(user) ||
        !user.permissions.includes("tools.use") ||
        scope !== user.office_id
      )
        throw Error("denied");
      const {
        rows: [row],
      } = await db.query<Source>(
        "select request,department,mode,budget,deadline::text,success,limits from studio.objectives where id=$1 and creator=$2 and version=$3",
        [goal, user.id, version],
      );
      if (!row) throw Error("denied");
      if (op === "begin") inspect(row);
      if (op === "apply") {
        const c = inspect(row);
        const {
          rows: [saved],
        } = await db.query(
          "select result from studio.planning_runs where goal=$1 and id=$2 and status='proposed'",
          [goal, ticket],
        );
        const p = saved?.result;
        if (
          !p ||
          p.room !== c.room ||
          p.mode !== c.mode ||
          !c.options.includes(
            p.steps.map((s: { kind: string }) => s.kind).join(","),
          )
        )
          throw Error("incomplete");
      }
      await db.query("select studio.planning($1,$2,$3,$4,$5,$6)", [
        scope,
        goal,
        version,
        ticket,
        op,
        payload,
      ]);
      return row;
    });
  try {
    if (command === "clarify")
      await call("clarify", {
        request: z.string().trim().min(1).max(800).parse(form.get("request")),
      });
    else if (command !== "begin" && command !== "analyze") await call(command);
    else {
      const model = localModel();
      if (!model) throw Error("absent");
      const source = await call("begin", { model });
      const controller = new AbortController();
      let checking = false;
      const poll = setInterval(async () => {
        if (checking) return;
        checking = true;
        try {
          const valid = await transaction(
            async (db, user) =>
              user?.office_id === scope &&
              (
                await db.query(
                  "select 1 from studio.planning_runs r join studio.objectives g on g.id=r.goal where r.id=$1 and r.status='running' and g.version=$2 and g.state='plan'",
                  [ticket, version],
                )
              ).rowCount === 1,
          );
          if (!valid) controller.abort();
        } catch {
          controller.abort();
        } finally {
          checking = false;
        }
      }, 1500);
      try {
        const result = await withInference(()=>adapter(fetch, command === "analyze")(
          source,
          model,
          controller.signal,
        ));
        await call("save", result);
      } catch (e) {
        const error: Reason = controller.signal.aborted
          ? "cancelled"
          : e instanceof Error && e.name === "TimeoutError"
            ? "timeout"
            : e instanceof TypeError
              ? "offline"
              : e instanceof Error &&
                  ["offline", "absent", "denied", "incomplete"].includes(
                    e.message,
                  )
                ? (e.message as Reason)
                : "invalid";
        await call("fail", {
          error,
          usage: e instanceof Error && "usage" in e ? e.usage : null,
        }).catch(() => null);
        status = error;
      } finally {
        clearInterval(poll);
      }
    }
  } catch (e) {
    status =
      e instanceof Error && Object.hasOwn(notices, e.message)
        ? e.message
        : "quota";
  }
  revalidatePath("/office", "layout");
  redirect(
    "/office?m=director&status=" +
      (status === "saved" ? "saved" : "ai-" + status) +
      "#goal-" +
      goal,
  );
}
