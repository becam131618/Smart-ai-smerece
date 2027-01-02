"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { transaction } from "./db";
import { manages } from "./permissions";
import { scout } from "./market-scout";
import {
  reportTool,
  analyse,
  importSeries,
  currentStudy,
  productFields,
} from "./research";

export async function research(form: FormData) {
  let status = "failed";
  try {
    const scope = z.uuid().parse(form.get("scope"));
    const [goal, v] = String(form.get("researchGoal")).split(":");
    const version = z.coerce.number().int().positive().parse(v);
    await transaction(async (db, user) => {
      if (
        !user ||
        !manages(user) ||
        user.office_id !== scope ||
        !reportTool.permissions.every((p) => user.permissions.includes(p))
      )
        throw Error("denied");
      const {
        rows: [g],
      } = await db.query(
        "select mode,to_char(now() at time zone 'UTC','YYYY-MM-DD') today from studio.objectives where office_id=$1 and id=$2 and version=$3",
        [scope, z.uuid().parse(goal), version],
      );
      if (!g) throw Error("stale");
      const extra: Record<string, unknown> = {};
      for (const field of Object.keys(productFields))
        if (form.get(field)) extra[field] = form.get(field);
      for (const field of ["price", "cost", "commission", "benchmark"])
        if (form.get(field)) extra[field] = Number(form.get(field));
      const data = currentStudy(
        importSeries(
          z.string().parse(form.get("group")),
          Number(form.get("period")),
          String(form.get("published") ?? ""),
          String(form.get("signals")),
          g.today,
        ),
        extra,
      );
      if (
        form.get("priceRef") &&
        !(
          await db.query(
            "select 1 from studio.market_observations where office_id=$1 and id=$2 and (record->>'observed')::date between $3::date-89 and $3::date",
            [scope, form.get("priceRef"), g.today],
          )
        ).rowCount
      )
        throw Error("format");
      const report = analyse(data, g.mode);
      await db.query("select studio.submit_research($1,$2,$3,$4,$5,$6)", [
        scope,
        goal,
        version,
        data,
        report.text,
        form.get("priceRef") ? z.uuid().parse(form.get("priceRef")) : null,
      ]);
    });
    status = "review";
  } catch (err) {
    if (
      err instanceof z.ZodError ||
      (err instanceof Error && err.message === "format")
    )
      status = "invalid";
  }
  revalidatePath("/office");
  redirect("/office?m=market&study=" + status + "#research");
}

export async function chooseMarket(form: FormData) {
  let route = "?m=market&study=failed#scout";
  try {
    const scope = z.uuid().parse(form.get("scope"));
    const op = z
      .enum(["on", "off", "saved", "ignored", "selected"])
      .parse(form.get("choice"));
    await transaction(async (db, u) => {
      if (
        !u ||
        u.office_id !== scope ||
        !manages(u) ||
        !reportTool.permissions.every((p) => u.permissions.includes(p))
      )
        throw Error("denied");
      const {
        rows: [{ today }],
      } = await db.query(
        "select to_char(now() at time zone 'UTC','YYYY-MM-DD') today from studio.offices where id=$1",
        [scope],
      );
      let key: string | null = null,
        goal = null;
      if (op !== "on" && op !== "off") {
        key = z.string().max(40).parse(form.get("candidate"));
        const days = z
          .union([z.literal(7), z.literal(30), z.literal(90)])
          .parse(Number(form.get("span")));
        const candidate = (await scout(db, scope, today, days)).find(
          (c) => c.key === key,
        );
        if (!candidate || form.get("asOf") !== today) throw Error("stale");
        if (op === "selected") {
          const mode = z
            .enum(["Affiliate", "Bán hàng"])
            .parse(form.get("sale"));
          if (candidate.mode && candidate.mode !== mode) throw Error("denied");
          const report = analyse(candidate.doc, mode);
          if (report.conflict || !report.leads.length) throw Error("stale");
          // The explicit selection approves this internal plan and the displayed research only.
          const {
            rows: [created],
          } = await db.query(
            "select studio.create_objective($1,$2,$3,'business',$4) id",
            [
              scope,
              crypto.randomUUID(),
              "Tìm nguồn " + mode + " · " + key,
              { mode },
            ],
          );
          goal = created.id;
          await db.query(
            "select studio.advance_objective($1,$2,0,'approve',null)",
            [scope, goal],
          );
          await db.query("select studio.submit_research($1,$2,1,$3,$4)", [
            scope,
            goal,
            candidate.doc,
            report.text,
          ]);
          await db.query(
            "select studio.advance_objective($1,$2,3,'accept',null)",
            [scope, goal],
          );
        }
      }
      await db.query("select studio.market_choice($1,$2,$3,$4)", [
        scope,
        op,
        key,
        goal,
      ]);
    });
    route = op === "selected" ? "?m=source#research" : "?m=market#scout";
  } catch {
    /* A stale card must be reloaded and explicitly chosen again. */
  }
  revalidatePath("/office");
  redirect("/office" + route);
}
