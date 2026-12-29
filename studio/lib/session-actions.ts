"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { transaction } from "./db";
import { authRequest, labMode } from "./auth-provider";

export async function endSessions(form:FormData) {
  const target=z.union([z.literal("all"),z.uuid()]).parse(form.get("session"));
  const all=target==="all";
  await transaction(async (db,user)=>{
    if (!user) throw Error("Phiên hết hạn");
    await db.query("select studio.end_sessions($1,$2)",[all ? null : target,all]);
  });
  if (all) {
    const jar=await cookies();
    const access=jar.get("verified_access")?.value;
    jar.delete("studio_session");
    for (const {name} of jar.getAll()) if (/^studio_access(\.\d+)?$/.test(name)) jar.delete(name);
    if(labMode() && access) await authRequest("logout",{},access).catch(()=>null);
    redirect("/storefront");
  }
  redirect("/office?m=settings");
}
