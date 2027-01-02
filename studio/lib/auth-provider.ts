import pg from "pg";
import { z } from "zod";

export function labMode() {
  const mode = process.env.STUDIO_AUTH ?? "local";
  if (mode === "local") return false;
  const db = new URL(process.env.DATABASE_URL || "");
  const bridge = new URL(process.env.AUTH_BRIDGE_URL || "");
  if (mode !== "supabase-lab" || process.env.STUDIO_TEST_DB !== "isolated" ||
    db.host !== "127.0.0.1:54618" || !["/postgres","/copy_postgres"].includes(db.pathname) || db.username !== "studio_app" || process.env.STUDIO_LAB_SCOPE !== "recovery-017" || process.env.VERCEL || db.search || bridge.search ||
    bridge.host !== db.host || bridge.pathname !== db.pathname || bridge.username !== "studio_bridge")
    throw Error("Cấu hình thử nghiệm không hợp lệ");
  return true;
}

export async function authRequest(path: string, body?: object, access?: string, method = body ? "POST" : "GET") {
  if (!labMode()) throw Error("Chưa bật thử nghiệm");
  return fetch("http://127.0.0.1:59999/" + path, {
    method, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4000),
    headers: { "Content-Type": "application/json", ...(access ? {Authorization: "Bearer " + access} : {}) },
    body: body && JSON.stringify(body),
  });
}

export async function verifiedSubject(access?: string) {
  if (!access) return null;
  const response = await authRequest("user", undefined, access);
  if (!response.ok) return null;
  const user = z.object({id:z.uuid(),email_confirmed_at:z.iso.datetime({offset:true})}).safeParse(await response.json());
  return user.success ? user.data.id : null;
}

export async function labLogin(email:string, password:string) {
  const response = await authRequest("token?grant_type=password", {email,password});
  if (!response.ok) return null;
  const {access_token:access} = await response.json();
  return exchange(access);
}

export async function exchange(access:string) {
  const subject = await verifiedSubject(access);
  if (!subject) return null;
  const client = new pg.Client({connectionString:process.env.AUTH_BRIDGE_URL,connectionTimeoutMillis:3000});
  await client.connect();
  try {
    const {rows:[{token}]} = await client.query("select studio.exchange_identity($1) token",[subject]);
    if (token) return {token,access};
    return null;
  } finally { await client.end(); }
}
