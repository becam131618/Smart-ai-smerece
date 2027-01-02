#!/usr/bin/env bash
# Chạy từ gốc repository. Chỉ sao lưu cụm tự tạo có dữ liệu thử.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../studio"
tmp=$(mktemp -d)
export PGPORT=54625 PGHOST=127.0.0.1 PGUSER=postgres PGPASSWORD="$(openssl rand -hex 24)"
cleanup() {
  if [[ -n ${web:-} ]];then kill "$web" 2>/dev/null || true; fi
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
# Exercise a real 023 database, including manual operations with the old application code.
base=b1d96f1550ce9840e33fb0ed59cd9beeb7439a45
git archive "$base" db lib tests/operations.check.mjs | tar -x -C "$tmp"
ln -s "$PWD/node_modules" "$tmp/node_modules"
node "$tmp/db/migrate.mjs"
node --test "$tmp/tests/operations.check.mjs"
snapshot(){
 for table in objectives tasks execution_runs planning_runs audit ledger office_memberships "${@:2}";do
  psql -XAt -v ON_ERROR_STOP=1 -d "$1" -c "select to_jsonb(t) from studio.$table t order by to_jsonb(t)::text"
 done
}
snapshot postgres >"$tmp/pre"
createdb -T postgres collision
psql -X -v ON_ERROR_STOP=1 -d collision -c "create table studio.queue_due(dummy int)"
if ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/collision" node db/migrate.mjs >"$tmp/error" 2>&1;then exit 1;fi
grep -q queue_due "$tmp/error"
test "$(psql -XAt -d collision -c "select max(version),to_regclass('studio.auto_queue') is null from public.studio_migrations")" = '23|t'
mkdir "$tmp/v24"
git archive b304f37e9b27d34cb7dde8b321ab74d54047231d db | tar -x -C "$tmp/v24"
node "$tmp/v24/db/migrate.mjs"
# 024 adds nullable worker_id, compare old business fields only.
snapshot postgres | sed 's/, "worker_id": null//g' |cmp - "$tmp/pre"
createdb -T postgres oldclient
DATABASE_URL="${DATABASE_URL%/*}/oldclient" ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/oldclient" node --test "$tmp/tests/operations.check.mjs"
snapshot postgres auto_queue >"$tmp/v24.state"
createdb -T postgres bad25
psql -X -v ON_ERROR_STOP=1 -d bad25 -c 'create table studio.dispatch_gate(dummy int)'
if ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/bad25" node db/migrate.mjs >"$tmp/ddl25" 2>&1;then exit 1;fi
grep -q dispatch_gate "$tmp/ddl25"
test "$(psql -XAt -d bad25 -c "select max(version),to_regprocedure('studio.runtime_epoch()') is null from public.studio_migrations")" = '24|t'
mkdir "$tmp/v25"
git archive 8f3d372c2bb0221166716cf817719d7d37e18614 db | tar -x -C "$tmp/v25"
node "$tmp/v25/db/migrate.mjs"
snapshot postgres auto_queue | cmp - "$tmp/v24.state"
createdb -T postgres bad26
psql -X -v ON_ERROR_STOP=1 -d bad26 -c 'create table studio.market_profiles(dummy int)'
if ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/bad26" node db/migrate.mjs >"$tmp/ddl26" 2>&1;then exit 1;fi
grep -q market_profiles "$tmp/ddl26"
test "$(psql -XAt -d bad26 -c "select max(version),to_regclass('studio.market_batches') is null from public.studio_migrations")" = '25|t'
mkdir "$tmp/v26"
git archive 5d55fe39e11abe98d1bcd46b823eb8d77ee39d7d db | tar -x -C "$tmp/v26"
node "$tmp/v26/db/migrate.mjs"
createdb -T postgres bad27
psql -X -v ON_ERROR_STOP=1 -d bad27 -c "create function studio.submit_research(uuid,uuid,int,jsonb,text,uuid) returns uuid language sql as 'select null::uuid'"
if ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/bad27" node db/migrate.mjs >"$tmp/ddl27" 2>&1;then exit 1;fi
grep -q submit_research "$tmp/ddl27"
test "$(psql -XAt -d bad27 -c "select max(version) from public.studio_migrations")" = 26
mkdir "$tmp/v27"
git archive 2ae2cbd1ec22adea141d7f85cb026c7294a8bf77 db | tar -x -C "$tmp/v27"
node "$tmp/v27/db/migrate.mjs"
createdb -T postgres bad28
psql -X -v ON_ERROR_STOP=1 -d bad28 -c "create table studio.market_picks(dummy int)"
if ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/bad28" node db/migrate.mjs >"$tmp/ddl28" 2>&1;then exit 1;fi
grep -q market_picks "$tmp/ddl28"
test "$(psql -XAt -d bad28 -c "select max(version),to_regclass('studio.market_watch') is null from public.studio_migrations")" = "27|t"
node db/migrate.mjs
node db/migrate.mjs
snapshot postgres auto_queue | sed 's/, "observation": null//g' | cmp - "$tmp/v24.state"
check(){ psql -XAt -v ON_ERROR_STOP=1 -d postgres -c "$1"; }
# Lab ONLY. Production reconciliation cannot be automated this way.
activate(){
 test "$(check 'select studio.dispatch_ready()')" = f
 check 'select studio.activate_dispatch(studio.runtime_epoch())'
 test "$(check 'select studio.dispatch_ready()')" = t
}
activate
export LAB_EMAIL="run-$(openssl rand -hex 8)@example.org" LAB_PASSWORD="$(openssl rand -hex 18)"
export WORKER_DATABASE_URL="postgresql://studio_runner:$(openssl rand -hex 18)@$PGHOST:$PGPORT/postgres"
cat >"$tmp/check.mjs" <<'NODE'
import {writeFileSync,readFileSync} from "node:fs";
import {Client} from "pg";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
const phase=process.argv[2];
const app=new Client({connectionString:process.env.DATABASE_URL});
const admin=new Client({connectionString:process.env.ADMIN_DATABASE_URL});
await admin.connect();await app.connect();
try{
 const sessionFile=new URL("./session",import.meta.url);
 if(phase==="physical"){
  await app.query("select set_config('studio.token',$1,false)",[readFileSync(sessionFile,"utf8")]);
  assert.equal((await app.query("select * from studio.me()")).rowCount,0);
  assert.equal((await app.query("select studio.session_matches(null) ok")).rows[0].ok,false);
  assert.equal((await app.query("select studio.dispatch_ready() ok")).rows[0].ok,false);
  assert.equal((await app.query("select count(*)::int n from studio.auto_queue")).rows[0].n,0);
  await assert.rejects(admin.query("select studio.activate_dispatch('wrong')"),/invalid environment/);
  await admin.query("select studio.activate_dispatch(studio.runtime_epoch())");
  assert.equal((await app.query("select * from studio.me()")).rowCount,0);
  assert.equal((await admin.query("select * from studio.auto_queue where enabled or lease is not null or ticket is not null")).rowCount,0);
  assert.equal((await admin.query("select * from studio.execution_runs where worker_id is not null and status='cancelled'")).rowCount,1);
 }
 const credentials=[process.env.LAB_EMAIL,process.env.LAB_PASSWORD];
 if(phase==="seed"){
  await admin.query("create role studio_runner login nosuperuser nobypassrls password '"+new URL(process.env.WORKER_DATABASE_URL).password+"' in role studio_worker");
  await app.query("select set_config('studio.token',studio.authenticate($1,$2,'Lab'),false)",credentials);
 }else await app.query("select set_config('studio.token',studio.authenticate($1,$2),false)",credentials);
 const {office_id:o}=(await app.query("select * from studio.me()")).rows[0];
 const goals=async()=>(await app.query("select * from studio.objectives order by created_at")).rows;
 if(phase==="seed"){
  for(let i=0;i<2;i++){
   const {id}=(await app.query("select studio.create_objective($1,$2,$3,'web','{}') id",[o,randomUUID(),"Website thử "+i])).rows[0];
   await app.query("select studio.advance_objective($1,$2,0,'approve',null)",[o,id]);
   await app.query("select studio.set_auto($1,$2,1,true,$3,'fixture')",[o,id,{source:"Thử nghiệm",audience:"Du khách",site:"Quán trà",pages:["Liên hệ"]}]);
  }
 }else if(phase==="rearm" || phase==="physical"){
  const [a,b]=await goals();
  assert.equal(a.state,"review");
  if(phase==="physical"){
   assert.equal(b.state,"failed");
   await app.query("select studio.advance_objective($1,$2,$3,'retry',null)",[o,b.id,b.version]);
   b.version++;
  }
  await app.query("select studio.set_auto($1,$2,$3,true,$4,'fixture')",[o,b.id,b.version,{source:"Thử nghiệm",audience:"Du khách",site:"Quán trà",pages:["Liên hệ"]}]);
 }else if(phase==="claim"){
   writeFileSync(sessionFile,(await app.query("select current_setting('studio.token') t")).rows[0].t,{mode:0o600});
   const w=new Client({connectionString:process.env.WORKER_DATABASE_URL});await w.connect();
   assert.ok((await w.query("select studio.work(gen_random_uuid(),'claim') packet")).rows[0].packet);
   await w.end();
 }else{
  const [a,b]=await goals();assert.equal(a.state,"review");assert.equal(b.state,"running");
  assert.equal((await app.query("select * from studio.execution_runs where status='review'")).rowCount,1);
  for(const g of [b])await app.query("select studio.set_auto($1,$2,$3,false,null,null)",[o,g.id,g.version]);
  await admin.query("revoke execute on function studio.work(uuid,text,uuid,jsonb) from studio_worker");
  for(const [i,op] of ["accept","start","submit","accept"].entries())
    await app.query("select studio.advance_objective($1,$2,$3,$4,'Đặc tả kiểm tra')",[o,a.id,a.version+i,op]);
  assert.equal((await goals())[0].position,2);
  assert.equal((await goals())[1].state,"failed");
  assert.equal((await app.query("select * from studio.execution_runs where status='approved'")).rowCount,1);
 }
}finally{await app.end();await admin.end()}
NODE
node "$tmp/check.mjs" seed
runner(){ env -u ADMIN_DATABASE_URL -u DATABASE_URL -u LAB_PASSWORD -u PGPASSWORD node worker.mjs "$@"; }
env -u ADMIN_DATABASE_URL -u DATABASE_URL -u LAB_PASSWORD -u PGPASSWORD node worker.mjs >"$tmp/worker" 2>&1 &
web=$!
wait_review(){
 for _ in {1..30};do
  if [[ $(psql -XAt -d postgres -c "select count(*) from studio.execution_runs where worker_id is not null and status='review'") == 1 ]];then return;fi
  sleep 1
 done
 return 1
}
wait_review
kill -TERM "$web";wait "$web";unset web
# Exercise both directions of reservation without contacting a model.
psql -X -v ON_ERROR_STOP=1 -d postgres <<'SQL'
begin;
do $test$
declare r studio.execution_runs; plan uuid:=gen_random_uuid();
begin
 select * into strict r from studio.execution_runs where worker_id is not null and status='review';
 insert into studio.planning_runs(id,office_id,goal,actor,expected,model) values(plan,r.office_id,r.goal,r.actor,0,'lab');
 begin
  insert into studio.execution_runs(id,office_id,goal,step,kind,staff,actor,tool,provider,input_version,task_version,origin,status,payload)
   values(gen_random_uuid(),r.office_id,r.goal,r.step,'content',3,r.actor,'ai.content','ai',0,999,'fixture','running','{}');
  raise exception 'missing execution guard';
 exception when raise_exception then if sqlerrm<>'quota' then raise;end if;end;
 update studio.planning_runs set status='cancelled' where id=plan;
 insert into studio.execution_runs(id,office_id,goal,step,kind,staff,actor,tool,provider,input_version,task_version,origin,status,payload)
  values(gen_random_uuid(),r.office_id,r.goal,r.step,'content',3,r.actor,'ai.content','ai',0,999,'fixture','running','{}');
 begin
  insert into studio.planning_runs(id,office_id,goal,actor,expected,model) values(gen_random_uuid(),r.office_id,r.goal,r.actor,0,'lab');
  raise exception 'missing planning guard';
 exception when raise_exception then if sqlerrm<>'quota' then raise;end if;end;
end $test$;
rollback;
select round(extract(epoch from finished-started)*1000,1) as worker_ms from studio.execution_runs where worker_id is not null;
update studio.auto_queue set due=now()+interval '1 hour';
SQL
# Keep work pending across an outage. Confirm a heartbeat after restart.
env -u ADMIN_DATABASE_URL -u DATABASE_URL -u LAB_PASSWORD -u PGPASSWORD node worker.mjs >"$tmp/reconnect" 2>&1 &
web=$!
pg_ctl -D "$tmp/db" -m fast -w stop
sleep 5
grep -q "Worker không thể" "$tmp/reconnect"
pg_ctl -D "$tmp/db" -l "$tmp/log" -w start
activate
for _ in {1..12};do
 if [[ $(psql -XAt -d postgres -c 'select count(*) from studio.worker_pulse where beat>pg_postmaster_start_time()') -ge 1 ]];then break;fi
 sleep 1
done
test "$(psql -XAt -d postgres -c 'select count(*) from studio.worker_pulse where beat>pg_postmaster_start_time()')" -ge 1
kill -TERM "$web";wait "$web";unset web
node "$tmp/check.mjs" rearm
node "$tmp/check.mjs" claim
# Freeze writes. Include an outstanding lease, then demonstrate quarantine on another database.
snapshot postgres auto_queue >"$tmp/final"
time pg_dump -Fc -f "$tmp/backup" postgres
stat -c 'Backup bytes %s' "$tmp/backup"
# Offline physical copy of the entire stopped cluster on the same host and port.
identity=$(check 'select studio.queue_cluster()')
pg_ctl -D "$tmp/db" -m fast -w stop
mv "$tmp/db" "$tmp/original"
cp -a "$tmp/original" "$tmp/db"
pg_ctl -D "$tmp/db" -l "$tmp/log" -w start
test "$(check 'select studio.queue_cluster()')" = "$identity"
sleep 16
runner --once
snapshot postgres auto_queue | cmp - "$tmp/final"
node "$tmp/check.mjs" physical
runner --once
test "$(check "select count(*) from studio.execution_runs where worker_id is not null and status='review'")" = 2
echo 'Cùng system_identifier và OID, khóa sau restore, vô hiệu phiên và lease, bật lại riêng đạt'

createdb restored
time pg_restore -1 -d restored "$tmp/backup"
snapshot restored auto_queue |cmp - "$tmp/final"
psql -X -v ON_ERROR_STOP=1 -d restored -c "delete from studio.sessions"
export ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/restored" DATABASE_URL="${DATABASE_URL%/*}/restored" WORKER_DATABASE_URL="${WORKER_DATABASE_URL%/*}/restored"
sleep 16
runner --once
snapshot restored auto_queue |cmp - "$tmp/final"
test "$(psql -XAt -d restored -c 'select studio.dispatch_ready()')" = f
node "$tmp/check.mjs" rollback
echo "023 → 024 → 025 → 026 → 027 → 028, DDL, mã cũ, mất kết nối, cách ly bản phục hồi và duyệt thủ công đạt"
