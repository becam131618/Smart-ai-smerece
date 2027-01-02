"use server";
import { marketIntent } from "./market-scout";
import { coordinate } from "./objective-actions";
import { normalize } from "./catalog";
import { manages, ledgerPermission } from "./permissions";
import { projection } from "./quotes";
import { outcomes } from "./contacts";
import { parseMetrics } from "./performance";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authRequest, exchange, labMode } from "./auth-provider";
import { serverAuth } from "./ssr";
import { cookies } from "next/headers";
import { z } from "zod";
import { transaction } from "./db";
export async function sign(form: FormData) {
  const register = form.get("mode") === "register";
  const back = "/storefront?auth=" + (register ? "register" : "login");
  const data = z
    .object({
      email: z.email().max(254),
      password: z.string().min(10).max(128),
      name: z.string().trim().min(1).max(90).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!data.success || (register && !data.data.name))
    redirect(back + "&error=invalid");
  const { email, password, name } = data.data;
  const lab = labMode();
  const allowed = await transaction(async db =>
    (await db.query("select studio.auth_gate($1,$2) ok",[email,register ? "register" : "login"])).rows[0].ok
  ).catch(() => false);
  if (!allowed || (lab && register)) redirect(back + "&error=invalid");
  const jar = await cookies();
  const external = lab ? await (async()=>{
    const auth=serverAuth({getAll:()=>[],setAll:items=>{
      for(const {name,value,options} of items) jar.set(name,value,{...options,httpOnly:true,maxAge:value?600:0});
    }}).auth;
    const {data:{session}}=await auth.signInWithPassword({email,password});
    if (!session) return null;
    const mapped=await exchange(session.access_token);
    if (!mapped) await auth.signOut({scope:"local"});
    return mapped;
  })().catch(()=>null) : null;
  if (lab && !external) redirect(back + "&error=invalid");
  const result = await transaction(async (db) => {
    const token = lab ? external?.token : (
      await db.query("select studio.authenticate($1,$2,$3) token", [
        email,
        password,
        register ? name : null,
      ])
    ).rows[0].token;
    if (!token) return null;
    await db.query("select set_config('studio.token',$1,true)", [token]);
    const role = (await db.query("select role from studio.me()")).rows[0]?.role;
    if (!role) {
      // authenticate đã tạo phiên nhưng văn phòng không còn được truy cập.
      await db.query("select studio.logout()");
      return null;
    }
    return { role, token };
  }).catch((e) => (e.code === "23505" ? null : undefined));
  if (!result)
    redirect(back + "&error=" + (result === null ? "invalid" : "db"));
  const options = {
    httpOnly: true, sameSite: "lax" as const, path: "/",
    secure: !(process.env.STUDIO_TEST_DB === "isolated" &&
      new URL(process.env.DATABASE_URL || "").hostname === "127.0.0.1"),
    maxAge: lab ? 600 : 43200,
  };
  jar.set("studio_session", result.token, options);

  redirect(result.role === "owner" ? "/owner" : "/office");
}
export async function logout() {
  await transaction(async (db) => {
    await db.query("select studio.logout()");
  });
  const jar = await cookies();
  const access = jar.get("verified_access")?.value;
  if (labMode() && access) await authRequest("logout?scope=local", {}, access).catch(() => null);
  for (const {name} of jar.getAll()) if (/^studio_access(\.\d+)?$/.test(name)) jar.delete(name);
  jar.delete("studio_session");
  redirect("/storefront");
}
export async function task(form: FormData) {
  const op = z
    .enum(["create", "approve", "pause", "resume"])
    .parse(form.get("op"));
  // Keep single sales tickets, but never feed website design into sourcing.
  if (op === "create") {
    const request = String(form.get("note") ?? "").trim();
    const text = normalize(request);
    const intent = marketIntent(request);
    if(intent && await transaction(async(_,u)=>!!u && manages(u) && u.office_id===form.get("scope") && ["tools.use","finance.read"].every(p=>u.permissions.includes(p)))) redirect("/office?"+intent+"#scout");
    if (/\b(web|website|landing page)\b/.test(text) ||
        (/\baffiliate\b/.test(text) && /\b(marketing|noi dung)\b/.test(text))) {
      const goal = new FormData();
      goal.set("command", "planGoal");
      goal.set("objective", request);
      goal.set("scope", String(form.get("scope")));
      goal.set("nonce", crypto.randomUUID());
      return coordinate(goal);
    }
  }
  const base = "/office?m=director";
  const result = await transaction(async (db, user) => {
    if (!manages(user)) throw Error();
    if (op === "create" && user?.office_id !== form.get("scope")) throw Error("staleOffice");
    const note = z
      .string()
      .trim()
      .min(["create", "approve"].includes(op) ? 1 : 0)
      .max(500)
      .parse(form.get("note") ?? "");
    const id = op === "create" ? null : z.uuid().parse(form.get("id"));
    const version =
      op === "create"
        ? null
        : z.coerce.number().int().nonnegative().parse(form.get("version"));
    const result = await db.query("select studio.task_action($1,$2,$3,$4) id", [
      op, id, version, note,
    ]);
    if (op === "approve") {
      // Check while task_action still holds the row lock, before committing the transition.
      const { rows } = await db.query("select stage,library_version from studio.visible_tasks() where not directed and id=$1", [id]);
      if (rows[0].stage === 3 && form.get("reportRevision") !== String(rows[0].library_version))
        throw Error("stale");
    }
    return result.rows[0].id as string;
  }).catch((e) => (["quota", "soldOut", "replacement", "stale"].includes(e.message) ? String(e.message) : "error"));
  redirect(
    base + (result.length === 36 ? "&id=" + result : "&status=" + result) +
      (result === "stale" ? "&id=" + form.get("id") : ""),
  );
}
export async function configure(form: FormData) {
  const ok = await transaction(async (db, user) => {
    if (user?.role !== "owner") throw Error();
    const limit = form.get("limit");
    await db.query("select studio.configure($1,$2,$3,$4)", [
      z.uuid().parse(form.get("id")),
      z.enum(["yes", "no"]).parse(form.get("enabled")) === "yes",
      limit === ""
        ? null
        : z.coerce.number().int().min(0).max(100000).parse(limit),
      z.string().regex(/^\d+$/).parse(form.get("revision")),
    ]);
    return true;
  }).catch(e => e.code === "P0002" ? "conflict" : false);
  redirect("/owner?m=offices&status=" + (ok === "conflict" ? "conflict" : ok ? "saved" : "error"));
}

import { parseSheet, rooms } from "./rooms";
export async function saveSheet(form: FormData) {
  const id = z.uuid().parse(form.get("id"));
  const room = String(form.get("room"));
  if (!Object.hasOwn(rooms, room)) redirect("/office");
  const status = await transaction(async (db, user) => {
    if (!manages(user)) throw Error();
    const version = z.coerce
      .number()
      .int()
      .nonnegative()
      .parse(form.get("version"));
    const values = parseSheet(room, form);
    if (room === "finance" && !user?.permissions.includes("finance.write")) throw Error();
    await db.query("select studio.save_sheet($1,$2,$3,$4)", [
      id,
      version,
      room,
      values,
    ]);
    // save_sheet holds the row lock. Roll back if new metrics invalidated the preview.
    if (room === "strategy" && form.has("budgetRevision")) {
      const revision = z.coerce.number().int().nonnegative().parse(form.get("budgetRevision"));
      const current = await db.query("select library_version from studio.visible_tasks() where not directed and id=$1", [id]);
      if (current.rows[0]?.library_version !== revision) throw Object.assign(new Error(), { code: "P0002" });
    }
    return "saved";
  }).catch((e) => (e.code === "P0002" ? "stale" : "invalid"));
  redirect("/office?m=" + room + "&id=" + id + "&status=" + status);
}

export async function rejectProduct(form: FormData) {
  const id = z.uuid().parse(form.get("id"));
  const version = z.coerce.number().int().nonnegative().parse(form.get("version"));
  const reason = z.string().trim().min(1).max(500).safeParse(form.get("reason"));
  const back = "/office?m=director&id=" + id;
  if (!reason.success) redirect(back + "&status=reason");
  const saved = await transaction(async (db, user) => {
    if (!manages(user)) return false;
    await db.query("select studio.reject_product($1,$2,$3)", [id, version, reason.data]);
    return true;
  }).catch(() => false);
  redirect(saved ? "/office?m=source&id=" + id + "#replacement" : back + "&status=stale");
}

export async function editContent(input: unknown) {
  const field = z.string().trim().min(1).max(4000);
  const data = z.object({
    id: z.uuid(), version: z.int().nonnegative(), revision: z.int().nonnegative(),
    date: z.iso.date(), decision: z.enum(["pending", "approved", "revise"]),
    draft: z.object({ headline: field, body: field, script: field, cta: field }).optional(),
  }).safeParse(input);
  if (!data.success) return "Kiểm tra đủ bốn phần, tối đa 4.000 ký tự mỗi phần.";
  const { id, version, revision, date, decision, draft } = data.data;
  try {
    await transaction(async (db, user) => {
      if (!manages(user)) throw Error();
      await db.query("select studio.edit_content($1,$2,$3,$4,$5,$6)",
        [id, version, revision, date, decision, decision === "pending" ? draft : null]);
    });
  } catch (error) {
    return (error as {code?: string}).code === "P0002"
      ? "Hồ sơ đã thay đổi. Sao chép chỉnh sửa rồi tải lại trang."
      : "Không lưu được. Kiểm tra độ dài nội dung và quyền sửa.";
  }
  revalidatePath("/office");
  return "";
}

export async function planPost(input: unknown) {
  const parsed = z.object({
    id: z.uuid(), version: z.int().nonnegative(), revision: z.int().nonnegative(),
    index: z.int().nonnegative(), command: z.enum(["scheduled", "done", "cancelled"]),
    day: z.iso.date().optional(), time: z.iso.time({ precision: -1 }).optional(),
  }).safeParse(input);
  if (!parsed.success) return "Kiểm tra ngày và giờ đăng.";
  const { id, version, revision, index, command, day, time } = parsed.data;
  try {
    await transaction(async (db, user) => {
      if (!manages(user)) throw Error();
      await db.query("select studio.plan_post($1,$2,$3,$4,$5,$6,$7)",
        [id, version, revision, index, command, day, time]);
    });
  } catch (error) {
    return (error as {code?: string}).code === "P0002"
      ? "Hồ sơ đã thay đổi. Tải lại trang trước khi sửa lịch."
      : "Không cập nhật được lịch. Kiểm tra ngày, giờ và quyền sửa.";
  }
  revalidatePath("/office");
  return "";
}

export async function saveMetrics(input: unknown, values: unknown) {
  const parsed = z.object({
    id: z.uuid(), version: z.int().nonnegative(), revision: z.int().nonnegative(),
    index: z.int().nonnegative(),
  }).safeParse(input);
  const metrics = parseMetrics(values);
  if (!parsed.success || !metrics)
    return "Nhập số nguyên không âm. Doanh thu từ quảng cáo không được vượt tổng doanh thu.";
  const { id, version, revision, index } = parsed.data;
  try {
    await transaction(async (db, user) => {
      if (!manages(user) || !user?.permissions.includes("finance.write")) throw Error();
      await db.query("select studio.save_metrics($1,$2,$3,$4,$5)",
        [id, version, revision, index, metrics]);
    });
  } catch (error) {
    return (error as {code?: string}).code === "P0002"
      ? "Hồ sơ đã thay đổi. Sao chép số liệu và tải lại trang."
      : "Không lưu được số liệu. Kiểm tra quyền sửa và trạng thái bài.";
  }
  revalidatePath("/office");
  return "";
}

export async function switchLead(form: FormData) {
  const id = z.uuid().parse(form.get("id"));
  const ok = await transaction(async (db, user) => {
    if (!manages(user)) throw Error();
    const version = z.int().nonnegative().parse(Number(z.string().min(1).parse(form.get("version"))));
    const index = z.int().min(-1).parse(Number(z.string().min(1).parse(form.get("index"))));
    await db.query("select studio.switch_lead($1,$2,$3)", [id, version, index]);
    return true;
  }).catch(() => false);
  redirect("/office?m=customers&id=" + id + (ok ? "#lead-sheet" : "&status=stale"));
}

export async function recordContact(form: FormData) {
  const id = z.uuid().parse(form.get("id"));
  const room = form.get("roomName") === "sales" ? "sales" : "customers";
  const status = await transaction(async (db, user) => {
    if (!manages(user)) throw Error();
    const version = z.coerce.number().int().nonnegative().parse(form.get("version"));
    const outcome = z.enum(outcomes).parse(form.get("outcome"));
    const detail = z.string().trim().min(1).max(800).parse(form.get("detail"));
    const next = form.get("appointment");
    await db.query("select studio.log_contact($1,$2,$3,$4,$5)", [
      id, version, outcome, detail, next ? z.iso.date().parse(next) : null,
    ]);
    return "saved";
  }).catch(e => e.code === "P0002" ? "stale" : "invalid");
  if (status === "saved") revalidatePath("/office");
  redirect("/office?m=" + room + "&id=" + id + "&status=" + status + (status === "saved" ? "#contact-log" : ""));
}

export async function reviewQuote(form: FormData) {
  const id = z.uuid().parse(form.get("id"));
  const decision = z.enum(["pending", "approved", "returned"]).parse(form.get("decision"));
  const submit = decision === "pending";
  const status = await transaction(async (db, user) => {
    if (!manages(user) || !user?.permissions.includes("finance.write")) throw Error();
    const number = (key: string) => z.coerce.number().int().parse(z.string().min(1).parse(form.get(key)));
    const affiliate = form.get("affiliate") === "yes";
    const inputs = submit ? {
      affiliate, price: String(form.get("price")), orders: String(form.get("orders")),
      cost: affiliate ? "0" : String(form.get("cost")), ads: String(form.get("ads")),
      other: String(form.get("other")), rate: String(form.get("rate")),
    } : null;
    if (inputs && !projection(inputs)) throw Error();
    const reason = submit ? null : z.string().trim().min(1).max(500).parse(form.get("reason"));
    await db.query("select studio.review_quote($1,$2,$3,$4,$5,$6)",
      [id, number("version"), number("lead"), decision, inputs, reason]);
    return "saved";
  }).catch(e => e.code === "P0002" ? "stale" : "invalid");
  if (status === "saved") revalidatePath("/office");
  redirect("/office?m=" + (submit ? "sales" : "director") + "&id=" + id + "&status=" + status +
    (status === "saved" ? "#quotes" : ""));
}

export async function postLedger(form: FormData) {
  const id = z.uuid().parse(form.get("id"));
  const status = await transaction(async (db, user) => {
    if (!manages(user) || form.get("confirm") !== "yes") throw Error();
    const version = z.string().regex(/^\d+$/).parse(form.get("version"));
    const action = z.enum(["income", "expense", "receivable", "payable", "payment", "void"]).parse(form.get("kind"));
    if (!user?.permissions.includes(ledgerPermission(action))) throw Error();
    const amount = action === "void" ? null : z.string().regex(/^[1-9]\d{0,11}$/).parse(form.get("amount"));
    const day = action === "void" ? null : z.iso.date().parse(form.get("day"));
    const due = ["receivable", "payable"].includes(action) ? z.iso.date().parse(form.get("due")) : null;
    const ref = ["payment", "void"].includes(action) ? z.uuid().parse(form.get("ref")) : null;
    const detail = z.string().trim().min(1).max(300).parse(form.get("detail"));
    await db.query("select studio.post_ledger($1,$2,$3,$4,$5,$6,$7,$8)",
      [id, version, action, amount, day, due, ref, detail]);
    return "saved";
  }).catch(e => e.code === "P0002" ? "stale" : "invalid");
  if (status === "saved") revalidatePath("/office");
  redirect("/office?m=finance&id=" + id + "&status=" + status + (status === "saved" ? "#ledger" : ""));
}
