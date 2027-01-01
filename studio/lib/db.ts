import { labMode, verifiedSubject } from "./auth-provider";
import type { Scenario } from "./profit";
import type { Report } from "./discovery";
import "server-only";
import { grants, labels } from "./permissions";
import { cookies } from "next/headers";
import { Pool, type PoolClient } from "pg";
export type User = {
  id: string;
  email: string;
  role: keyof typeof labels;
  permissions: string[];
  enabled: boolean;
  office_id: string | null;
};
export type Office = {
  id: string;
  name: string;
  enabled: boolean;
  revision: number;
  task_limit: number | null;
};
export type Task = {
  assignee?: string | null;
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
// A session lock covers inference across app instances, without holding a transaction.
export async function withInference<T>(invoke:()=>Promise<T>) {
  if(!pool) throw Error("offline");
  const client=await pool.connect();
  try {
    const r=await client.query("select pg_try_advisory_lock(24003) available");
    if(!r.rows[0].available) throw Error("quota");
    return await invoke();
  } finally {
    // Discard the connection so a session lock cannot leak to the next request.
    client.release(true);
  }
}
export async function transaction<T>(
  fn: (db: PoolClient, user?: User) => Promise<T>,
) {
  const jar = await cookies();
  const lab = labMode();
  const subject = lab ? await verifiedSubject(jar.get("verified_access")?.value) : null;
  const token = lab && !subject ? "" : jar.get("studio_session")?.value || "";
  const url = process.env.DATABASE_URL;
  if (!url || new URL(url).username !== "studio_app")
    throw Error("Chưa cấu hình Studio");
  pool ??= new Pool({ connectionString: url, connectionTimeoutMillis: 4000 });
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query("select set_config('studio.token',$1,true)", [token]);
    await db.query("select studio.pin_session()");
    if (token && !(await db.query("select studio.session_matches($1) ok",[subject])).rows[0].ok)
      await db.query("select set_config('studio.token','',true)");
    const result = await fn(
      db,
      (await db.query<User>("select *,true as enabled,array(select k from unnest($1::text[]) k where studio.can(k)) permissions from studio.me()", [Object.keys(grants)])).rows[0],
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
export async function readSpace(owner: boolean, filter: {history?:string;runState?:string;since?:string;page?:string;step?:string}={}) {
  const page=Math.min(5,Math.max(1,Number.parseInt(filter.page??"1",10)||1));
  const since=filter.since && /^\d{4}-\d{2}-\d{2}$/.test(filter.since)&&Number.isFinite(Date.parse(filter.since))?new Date(filter.since):null;
  return transaction(async (db, user) => {
    if (!user || owner !== (user.role === "owner")) return null;
    const offices = (
      await db.query<Office>(
        "select id,name,enabled,task_limit,revision from studio.offices order by created_at desc",
      )
    ).rows;
    const rows = owner
      ? []
      : (
          await db.query<Task & {directed:boolean}>(
            "select directed,assignee,id,title,stage,paused,version,history,dossier,discovery,plans,library,library_version,other_leads,contacts,quotes from studio.visible_tasks() order by created_at desc",
          )
        ).rows;
    const accounts = owner
      ? (
          await db.query<User>(
            "select id,email,role,office_id,enabled from studio.accounts order by email",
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
    const choices = (await db.query<{id:string; name:string; role:User["role"]}>("select * from studio.my_offices()")).rows;
    const members = user.role === "workspace_owner" ? (await db.query<{
      account_id:string; role:User["role"]; status:string; permissions:string[]
    }>("select account_id,role,status,permissions from studio.office_memberships order by created_at")).rows : [];
    const log = user.role === "workspace_owner" ? (await db.query<{event:string}>("select event from studio.audit order by id desc limit 20")).rows : [];
    const goals = owner ? [] : (await db.query<import("./operations").Objective>(
      `select g.*,q.enabled automatic,q.problem,q.due,q.lease,
        studio.dispatch_ready() dispatch_ready,studio.worker_health() heartbeat,
        coalesce(studio.worker_health()>clock_timestamp()-interval '15 seconds',false) alive,
        (select count(*) from studio.execution_runs y where y.goal=g.id) history_count,
        (select coalesce(sum(pg_column_size(z)),0) from studio.execution_runs z) visible_bytes,
        coalesce((select jsonb_agg(jsonb_build_object(
        'started',x.started,'background',x.worker_id is not null,'id',x.id,'step',x.step,'status',x.status,'tool',x.tool,'origin',x.origin,
        'task_version',x.task_version,'model',x.model,'tokens_in',x.tokens_in,'tokens_out',x.tokens_out,
        'error_code',x.error_code,'ms',floor(extract(epoch from (x.finished-x.started))*1000),
        'text',x.result->>'text') order by x.started desc)
        from (select * from studio.execution_runs y where y.goal=g.id
          and (g.id::text<>$1 or (($2='' or y.status=$2) and ($3::date is null or y.started>=$3::date)
          and ($4='' or y.step::text=$4)))
          order by y.started desc limit 6 offset case when g.id::text=$1 then $5::int else 0 end) x),'[]') executions, coalesce((select jsonb_agg(jsonb_build_object(
        'id',r.id,'expected',r.expected,'model',r.model,'status',r.status,
        'expired',r.status='running' and started<now()-interval '60 seconds',
        'ms',floor(extract(epoch from (finished-started))*1000),'error_code',error_code,
        'result',result,'usage',usage) order by started desc)
        from studio.planning_runs r where r.goal=g.id),'[]') runs
        from studio.objectives g left join studio.auto_queue q on q.goal=g.id order by g.created_at desc`,
        [filter.history??"",filter.runState??"",since,filter.step??"",(page-1)*5]
    )).rows;
    const tasks = rows.filter(t=>!t.directed);
    const directedCount = rows.filter(t=>t.directed && t.stage<4).length;
    for(const goal of goals) {
      goal.historyPage=goal.id===filter.history?page:1;
      goal.historyFilter=goal.id===filter.history?{runState:filter.runState??"",step:filter.step??"",since:since?.toISOString().slice(0,10)??""}:{runState:"",step:"",since:""};
    }
    return { goals, directedCount, user, offices, tasks, accounts, events, choices, members, log };
  });
}
export type Space = NonNullable<Awaited<ReturnType<typeof readSpace>>>;
