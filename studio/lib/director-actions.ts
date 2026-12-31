"use server";
import { manages } from "./permissions";
import { validateSelection } from "./day-plan";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { withInference, transaction, type Task } from "./db";
import { localModel } from "./drafting";
import { directorDraft } from "./director-ai";
import { recommendations } from "./coordination";
import { vietnamDay } from "./sales-board";

export async function assignRoom(form: FormData) {
  const id = z.uuid().parse(form.get("id"));
  const status = await transaction(async (db, user) => {
    if (!manages(user)) throw Error();
    const version = z.string().regex(/^\d+$/).parse(form.get("version"));
    const note = z.string().trim().min(1).max(500).parse(form.get("instruction"));
    const due = z.iso.date().parse(form.get("deadline"));
    await db.query("select studio.assign_room($1,$2,$3,$4,$5,$6)",
      [id, version, form.get("destination"), note, due, form.get("urgent") === "yes"]);
    return "saved";
  }).catch(e => e.code === "P0002" ? "stale" : "invalid");
  if (status === "saved") revalidatePath("/office");
  redirect("/office?m=director&id=" + id + "&status=" + status + (status === "saved" ? "#coordination" : ""));
}

export async function suggestAssignment(id: string, version: number, room: string) {
  const model = localModel();
  if (!model) return null;
  try {
    const t = await transaction(async (db, user) => {
      if (!manages(user) || !user?.permissions.includes("tools.use")) throw Error();
      return (await db.query<Task>("select * from studio.visible_tasks() where not directed and id=$1 and version=$2 and not paused and stage<4",
        [z.uuid().parse(id), z.int().nonnegative().parse(version)])).rows[0];
    });
    if (!t) return null;
    const signals = recommendations(t, vietnamDay(Date.now())).map(item => item.text);
    return await withInference(()=>directorDraft(t.stage, room, signals, model));
  } catch { return null; }
}

export async function approveDayPlan(id: string, version: number, day: string, form: FormData) {
  z.uuid().parse(id);
  const status = await transaction(async (db, user) => {
    if (!manages(user)) throw Error();
    if (day !== vietnamDay(Date.now())) return "stale";
    const task = (await db.query<Task>("select * from studio.visible_tasks() where not directed and id=$1 and version=$2",
      [id, z.int().nonnegative().parse(version)])).rows[0];
    if (!task || task.paused || task.stage >= 4) return "stale";
    const selected = z.array(z.string()).parse(form.getAll("pick"));
    validateSelection(task, day, selected);
    for (const [index, room] of selected.entries()) {
      const note = z.string().trim().min(1).max(500).parse(form.get("note-" + room));
      await db.query("select studio.assign_room($1,$2,$3,$4,$5,$6)",
        [id, version + index, room, note, day, form.has("urgent-" + room)]);
    }
    return "saved";
  }).catch(e => e.code === "P0002" ? "stale" : "invalid");
  if (status === "saved") revalidatePath("/office");
  redirect("/office?m=director&id=" + id + "&status=" + status + (status === "saved" ? "#coordination" : ""));
}
