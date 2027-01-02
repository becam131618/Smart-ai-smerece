"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { transaction } from "./db";
import { manages } from "./permissions";
import { classify, actions } from "./operations";
import { readHandoff } from "./capabilities";
import { normalize } from "./catalog";

export async function coordinate(form: FormData) {
  const field = (name: string) => String(form.get(name) ?? "").trim();
  let anchor = "objectives";
  let status = "saved";
  try {
    await transaction(async (db, user) => {
      const scope = z.uuid().parse(field("scope"));
      if (!user || !manages(user) || scope !== user.office_id) throw Error();
      const op =
        field("command") === "planGoal"
          ? "create"
          : z.enum(Object.keys(actions)).parse(field("command"));
      if (op === "create") {
        const note = z.string().min(1).max(2000).parse(field("objective"));
        const room = classify(note, field("department") || (/chien dich/.test(normalize(note)) && !/web/.test(normalize(note))?"business":""));
        const opts = {
          mode:
            room === "business"
              ? field("mode") ||
                (/\baffiliate\b/.test(normalize(note)) ? "Affiliate" : null)
              : null,
          success: field("success") || null,
          limits: field("limits") || null,
          deadline: field("deadline") || null,
          priority: field("priority") || null,
          budget: field("budget") || null,
        };
        const {
          rows: [{ id }],
        } = await db.query(
          "select studio.create_objective($1,$2,$3,$4,$5) id",
          [scope, z.uuid().parse(field("nonce")), note, room, opts],
        );
        anchor = "goal-" + id;
      } else {
        const id = z.uuid().parse(field("goal"));
        if (
          !["pause", "cancel", "approve"].includes(op) &&
          !user.permissions.includes("tools.use")
        )
          throw Error();
        if (op === "start" || op === "retry") {
          const { rows: [step] } = await db.query(
            "select steps->position->'input' as packet,steps->position->>'depends' as prior from studio.objectives where id=$1 and office_id=$2 and position>0",
            [id, scope],
          );
          // Pre-022 approved drafts stay readable under the existing database checks.
          if (step?.packet?.schema !== undefined)
            readHandoff(step.packet, id, scope, step.prior);
        }
        await db.query("select studio.advance_objective($1,$2,$3,$4,$5)", [
          scope,
          id,
          z.string().regex(/^\d+$/).parse(field("version")),
          op,
          field("result"),
        ]);
        anchor = "goal-" + id;
      }
    });
    revalidatePath("/office", "layout");
  } catch (err) {
    status =
      err instanceof Error &&
      ["clarify", "quota", "stale"].includes(err.message)
        ? err.message
        : (err as { code?: string })?.code === "23505"
          ? "duplicate"
          : "error";
  }
  redirect(
    "/office?m=director&status=" +
      status +
      "#" +
      (status === "saved" ? anchor : "objectives"),
  );
}
