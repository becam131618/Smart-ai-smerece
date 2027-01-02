#!/usr/bin/env bash
# Chạy từ gốc repository. Chỉ sao lưu cụm tự tạo có dữ liệu thử.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../studio"
tmp=$(mktemp -d)
export PGPORT=54614 PGHOST=127.0.0.1 PGUSER=postgres PGPASSWORD="$(openssl rand -hex 24)"
cleanup() {
  if [[ -f "$tmp/db/postmaster.pid" ]]; then
    pg_ctl -D "$tmp/db" -m fast -w stop || return 1
  fi
  rm -rf -- "$tmp"
}
trap cleanup EXIT
printf '%s\n' "$PGPASSWORD" > "$tmp/pw"
initdb -D "$tmp/db" -U postgres --auth=scram-sha-256 --pwfile="$tmp/pw" -E UTF8 --locale=C
pg_ctl -D "$tmp/db" -o "-k $tmp -h 127.0.0.1 -p $PGPORT" -l "$tmp/log" -w start
export STUDIO_TEST_DB=isolated
export ADMIN_DATABASE_URL="postgresql://postgres:$PGPASSWORD@$PGHOST:$PGPORT/postgres"
export DATABASE_URL="postgresql://studio_app:$(openssl rand -hex 24)@$PGHOST:$PGPORT/postgres"
pnpm run migrate
node --test tests/isolation.check.mjs tests/operations.check.mjs tests/observations.check.mjs tests/research.check.mjs tests/scout.check.mjs
time pg_dump -Fc -f "$tmp/data" postgres
stat -c "Dump bytes %s" "$tmp/data"
psql -XAt -d postgres -c "select pg_database_size(current_database()),count(*) filter(where contype='f'),count(*) filter(where contype='p'),count(*) filter(where contype='u'),count(*) filter(where contype='c') from pg_constraint where connamespace='studio'::regnamespace"
pg_dumpall --roles-only --no-role-passwords -f "$tmp/roles"
grep -q studio_app "$tmp/roles"
createdb -T template0 restored
time pg_restore --exit-on-error --single-transaction -d restored "$tmp/data"
for db in postgres restored; do
  psql -XAt -v ON_ERROR_STOP=1 -d "$db" > "$tmp/$db.counts" <<'SQL'
select count(*),md5(string_agg(to_jsonb(o)::text,',' order by id)) from studio.market_observations o;
select count(*),md5(string_agg(to_jsonb(o)::text,',' order by id)) from studio.market_profiles o;
select count(*),md5(string_agg(to_jsonb(p)::text,',' order by office_id,candidate)) from studio.market_picks p;
select count(*),md5(string_agg(to_jsonb(w)::text,',' order by office_id)) from studio.market_watch w;
select 'migration',count(*) from public.studio_migrations;
select count(*),md5(string_agg(to_jsonb(b)::text,',' order by id)) from studio.market_batches b;
select count(*),md5(string_agg(to_jsonb(r)::text,',' order by id)) from studio.execution_runs r where observation is not null;
select count(*),md5(string_agg(to_jsonb(r)::text,',' order by id)) from studio.execution_runs r where tool='market.report';
select 'accounts',count(*) from studio.accounts;
select 'memberships',count(*) from studio.office_memberships;
select 'sessions',count(*) from studio.sessions;
select 'offices',count(*) from studio.offices;
select 'tasks',count(*),count(dossier->'source'),count(dossier->'customers') from studio.tasks;
select 'objectives',count(*),md5(string_agg(to_jsonb(g)::text,',' order by id)) from studio.objectives g;
select 'audit',count(*) from studio.audit;
select 'ledger',count(*),sum(amount) from studio.ledger;
select 'FK',count(*) from pg_constraint where connamespace='studio'::regnamespace and contype='f' and convalidated;
select 'RLS',count(*) from pg_class where relnamespace='studio'::regnamespace and relrowsecurity;
select policyname,cmd,qual,with_check from pg_policies where schemaname='studio' order by policyname;
-- pg_restore may omit an explicit owner-only ACL. Expand the effective defaults.
select relname,array(select x::text from unnest(coalesce(relacl,acldefault(case when relkind='S' then 's'::"char" else 'r'::"char" end,relowner))) x order by 1) from pg_class where relnamespace='studio'::regnamespace order by relname;
select c.relname,a.attname,a.attacl from pg_attribute a join pg_class c on a.attrelid=c.oid where c.relnamespace='studio'::regnamespace and a.attacl is not null order by 1,2;
select proname,proacl,prosecdef,proconfig from pg_proc where pronamespace='studio'::regnamespace order by proname;
select 'invalid',count(*) from studio.ledger l join studio.tasks t on t.id=l.task_id
left join studio.office_memberships a on a.account_id=l.actor and a.office_id=l.office_id where l.office_id<>t.office_id or a.id is null or l.amount<=0;
SQL
done
cmp "$tmp/postgres.counts" "$tmp/restored.counts"
grep -Fx 'invalid|0' "$tmp/restored.counts"
head -10 "$tmp/restored.counts"
psql -X -v ON_ERROR_STOP=1 -d restored -c 'delete from studio.sessions'
export ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/restored"
export DATABASE_URL="${DATABASE_URL%/*}/restored"
pnpm run migrate
node --test tests/rls.check.mjs
# Kiểm tra đăng nhập dưới đúng quyền web và đọc lại sau commit ở đích.
node --input-type=module <<'NODE'
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
const db = new Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  const { rows: [info] } = await db.query("select current_user, current_database()");
  assert.equal(info.current_user, "studio_app");
  assert.equal(info.current_database, "restored");
  const email = randomUUID() + "@example.org", password = randomUUID();
  for (const register of [true, false]) {
    await db.query("begin");
    const { rows: [session] } = await db.query(
      "select studio.authenticate($1,$2,$3) token", [email,password,register ? "Phục hồi" : null]);
    assert.ok(session.token);
    await db.query("select set_config('studio.token',$1,true)", [session.token]);
    const original = (await db.query("select * from studio.me()")).rows[0];
    assert.equal(original.role,"workspace_owner");
    await db.query("select set_config('studio.office_id',$1,true),set_config('studio.role','owner',true),set_config('studio.membership',$2,true)",[randomUUID(),randomUUID()]);
    assert.deepEqual((await db.query("select * from studio.me()")).rows[0],original);
    assert.equal((await db.query("select id from studio.offices")).rowCount,1);
    if (register) await db.query("select studio.task_action('create',null,null,'Kiểm chứng sau phục hồi')");
    const tasks = await db.query("select title from studio.tasks");
    assert.deepEqual(tasks.rows, [{title:"Kiểm chứng sau phục hồi"}]);
    await db.query("select studio.logout()");
    await db.query("commit");
  }
  console.log("Đạt đăng ký, đăng nhập, nhiệm vụ và đăng xuất trên restored");
} finally {
  await db.end();
}
NODE

# Roll back the optional collection capability on the isolated restore only.
psql -X -v ON_ERROR_STOP=1 -d restored <<'SQL'
revoke execute on function studio.submit_research(uuid,uuid,int,jsonb,text,uuid) from studio_app;
revoke execute on function studio.begin_market(uuid,text),studio.finish_market(uuid,uuid,jsonb,text),studio.submit_market(uuid,uuid,int,uuid) from studio_app;
do $$
begin
 if has_function_privilege('studio_app','studio.begin_market(uuid,text)','execute')
 or has_function_privilege('studio_app','studio.finish_market(uuid,uuid,jsonb,text)','execute')
 or has_function_privilege('studio_app','studio.submit_market(uuid,uuid,int,uuid)','execute')
 or has_function_privilege('studio_app','studio.submit_research(uuid,uuid,int,jsonb,text,uuid)','execute')
 or not exists(select from studio.execution_runs where tool='market.report' and status='approved')
 or not exists(select from studio.execution_runs r join studio.market_observations o on r.observation=o.id
    and r.office_id=o.office_id where r.status='approved' and o.version=2)
 then raise exception 'market rollback';end if;
end $$;
SQL
