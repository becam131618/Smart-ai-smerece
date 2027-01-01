"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { transaction } from "./db";
import { manages } from "./permissions";
import {
  manual,
  keyword,
  matchPrices,
  sourceTool,
  type Profile,
} from "./observations";
import { readPrices } from "./open-prices";
export async function observe(form: FormData) {
  let status = "invalid";
  try {
    const scope = z.uuid().parse(form.get("scope"));
    const op = z
      .enum(["user", "open-prices", "submit"])
      .parse(form.get("operation"));
    const query = (sql: string, args: unknown[]) =>
      transaction(async (db, u) => {
        if (
          !u ||
          !manages(u) ||
          u.office_id !== scope ||
          !sourceTool.permissions.every((p) => u.permissions.includes(p))
        )
          throw Error("denied");
        return (await db.query(sql, [scope, ...args])).rows[0];
      });
    if (op === "submit") {
      const [goal, version] = String(form.get("target")).split(":");
      await query("select studio.submit_market($1,$2,$3,$4)", [
        z.uuid().parse(goal),
        z.coerce.number().int().nonnegative().parse(version),
        z.uuid().parse(form.get("obs")),
      ]);
      status = "review";
    } else {
      const term =
        op === "open-prices" ? keyword.parse(form.get("keyword")) : "";
      let rows: Profile[] =
        op === "user"
          ? [
              manual(
                Object.fromEntries(
                  [...form].filter(
                    (pair): pair is [string, string] =>
                      typeof pair[1] === "string",
                  ),
                ),
              ),
            ]
          : [];
      const { ticket } = await query(
        "select studio.begin_market($1,$2) ticket",
        [op],
      );
      status = "ok";
      if (op === "open-prices") {
        try {
          rows = matchPrices(await readPrices(), term);
          if (!rows.length) status = "empty";
        } catch (err) {
          status =
            err instanceof Error && err.message === "limited"
              ? "limited"
              : "offline";
        }
      }
      await query("select studio.finish_market($1,$2,$3,$4)", [
        ticket,
        JSON.stringify(rows),
        status,
      ]);
    }
  } catch (err) {
    status =
      err instanceof z.ZodError
        ? "invalid"
        : err instanceof Error && err.message === "quota"
          ? "limited"
          : "failed";
  }
  revalidatePath("/office");
  redirect("/office?m=market&collection=" + status + "#observations");
}
