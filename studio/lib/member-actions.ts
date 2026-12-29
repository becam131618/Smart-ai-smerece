"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { transaction } from "./db";
import { grants, manages } from "./permissions";

export async function membership(form:FormData) {
  const op = form.get("operation");
  const path = op === "account" ? "/owner?m=accounts" : op === "switch" ? "/office?m=home" : op === "work" ? "/office?m=tasks" : "/office?m=settings";
  const ok = await transaction(async (db,user)=>{
    if (!user) throw Error();
    const target=z.uuid().parse(form.get("target"));
    if (op === "account") {
      if (user.role!=="owner") throw Error();
      await db.query("select studio.set_account($1,$2)",[target,z.enum(["yes","no"]).parse(form.get("active"))==="yes"]);
    } else {
      const scope=z.uuid().parse(form.get("scope"));
      if (user.office_id!==scope) throw Error();
      if(op==="switch") {
        await db.query("select studio.switch_office($1,$2)",[scope,target]);
      } else if(op==="work") {
        if(!manages(user) && user.role!=="member") throw Error();
        await db.query("select studio.member_task($1,$2,$3,$4)",[target,z.string().regex(/^\d+$/).parse(form.get("version")),
          manages(user)?z.uuid().parse(form.get("recipient")):null,
          user.role==="member"?z.string().trim().min(1).max(500).parse(form.get("result")):null]);
      } else if(op==="member" && user.role==="workspace_owner" && target!==user.id) {
        const caps=form.getAll("grant").map(g=>z.enum(Object.keys(grants)).parse(g));
        await db.query("select studio.manage_member($1,$2,$3,$4,$5)",[scope,target,
          z.enum(["manager","member","viewer"]).parse(form.get("role")),
          z.enum(["active","disabled","revoked"]).parse(form.get("state")),caps]);
      } else throw Error();
    }
    return true;
  }).catch(()=>false);
  if(ok) revalidatePath("/office","layout");
  redirect(path+"&status="+(ok?"saved":"error"));
}
