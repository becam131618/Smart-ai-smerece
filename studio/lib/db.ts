import type { Scenario } from "./profit";
import type { Report } from "./discovery";
import "server-only";
import { cookies } from "next/headers";
import { Pool, type PoolClient } from "pg";
export type User = {
  id: string;
  email: string;
  role: "owner" | "manager" | "viewer";
  office_id: string | null;
};
export type Office = {
  id: string;
  name: string;
  enabled: boolean;
  task_limit: number | null;
};
export type Task = {
  contacts: import("./contacts").Contact[];
  quotes: import("./quotes").Quote[];
  other_leads: { quotes?: import("./quotes").Quote[]; contacts?: import("./contacts").Contact[]; customers?: Record<string, string>; sales?: Record<string, string> }[];
  library: import("./daily-content").ContentVersion[];
  library_version: number;
  plans: Record<string, Scenario>;
  discovery: Report | null;
  dossier: Record<string, Record<string, string>>;
  id: string;
  title: string;
  stage: number;
  paused: boolean;
  version: number;
  history: { room?: string; due?: string; urgent?: boolean; at: string; action: string; note: string; source?: Record<string, string> | null; analysis?: Record<string, string> | null; code?: string; stock?: string; detail?: string }[];
};
export type EventRow = {
  event: string;
  created_at: Date;
  name: string;
  email: string;
};
let pool: Pool | undefined;
export async function transaction<T>(
  fn: (db: PoolClient, user?: User) => Promise<T>,
) {
  const token = (await cookies()).get("studio_session")?.value || "";
  const url = process.env.DATABASE_URL;
  if (!url || new URL(url).username !== "studio_app")
    throw Error("Chưa cấu hình Studio");
  pool ??= new Pool({ connectionString: url, connectionTimeoutMillis: 4000 });
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query("select set_config('studio.token',$1,true)", [token]);
    const result = await fn(
      db,
      (await db.query<User>("select * from studio.me()")).rows[0],
    );
    await db.query("commit");
    return result;
  } catch (e) {
    await db.query("rollback");
    throw e;
  } finally {
    db.release();
  }
}
export async function readSpace(owner: boolean) {
  return transaction(async (db, user) => {
    if (!user || owner !== (user.role === "owner")) return null;
    const offices = (
      await db.query<Office>(
        "select id,name,enabled,task_limit from studio.offices order by created_at desc",
      )
    ).rows;
    const tasks = owner
      ? []
      : (
          await db.query<Task>(
            "select id,title,stage,paused,version,history,dossier,discovery,plans,library,library_version,other_leads,contacts,quotes from studio.tasks order by created_at desc",
          )
        ).rows;
    const accounts = owner
      ? (
          await db.query<User>(
            "select id,email,role,office_id from studio.accounts order by email",
          )
        ).rows
      : [];
    const events = owner
      ? (
          await db.query<EventRow>(
            "select event,a.created_at,o.name,u.email from studio.audit a join studio.offices o on a.office_id=o.id join studio.accounts u on a.actor=u.id order by a.id desc limit 100",
          )
        ).rows
      : [];
    return { user, offices, tasks, accounts, events };
  });
}
export type Space = NonNullable<Awaited<ReturnType<typeof readSpace>>>;
