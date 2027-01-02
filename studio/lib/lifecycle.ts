"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authRequest, labMode } from "./auth-provider";
import { transaction } from "./db";

export async function lifecycle(form: FormData) {
  if (!labMode()) throw Error("Chưa bật thử nghiệm");
  const done = "/storefront?auth=login&notice=sent";
  const email = z.email().max(254).safeParse(form.get("email"));
  const action = form.get("flow");
  if (!email.success || !email.data.endsWith("@example.org")) redirect(done);
  const allowed = await transaction(async db =>
    (await db.query("select studio.auth_gate($1,$2) ok",[email.data,action])).rows[0].ok);
  if (!allowed) redirect(done);
  const password = z.string().min(10).max(128).safeParse(form.get("password"));
  const code = z.string().min(20).max(256).safeParse(form.get("code"));
  let success = false;
  try {
    if (action === "recover") await authRequest("recover",{email:email.data});
    if (action === "resend") await authRequest("resend",{type:"signup",email:email.data});
    if (action === "register" && password.success)
      await authRequest("signup",{email:email.data,password:password.data});
    if ((action === "confirm" || action === "reset") && code.success) {
      const verified = await authRequest("verify", {type:action === "confirm" ? "signup" : "recovery",token_hash:code.data});
      if (verified.ok) {
        const {access_token:access,user} = await verified.json();
        if (user.email === email.data) {
          success = action === "confirm" || (password.success &&
            (await authRequest("user",{password:password.data},access,"PUT")).ok);
        }
        await authRequest(success && action === "reset" ? "logout" : "logout?scope=local",{},access);
      }
    }
  } catch { success = false; }
  if (action === "reset" || action === "confirm")
    redirect(success ? "/storefront?auth=login&notice=ok" : "/storefront?auth=login&error=invalid");
  redirect(done);
}
