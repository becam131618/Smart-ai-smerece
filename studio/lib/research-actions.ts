"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { transaction } from "./db";
import { manages } from "./permissions";
import { reportTool, analyse, importSeries } from "./research";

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
      const data = importSeries(
        z.string().parse(form.get("group")),
        Number(form.get("period")),
        String(form.get("published") ?? ""),
        String(form.get("signals")),
        g.today,
      );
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
