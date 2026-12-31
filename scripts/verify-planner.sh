#!/usr/bin/env bash
# Chạy từ gốc repository. Chỉ sao lưu cụm tự tạo có dữ liệu thử.
set -euo pipefail
: "${OLLAMA_MODEL:?Chọn model có sẵn trong lab}"
[[ ${EVALUATE_LOCAL:-} == yes ]] || exit 1
umask 077
cd "$(dirname "$0")/../studio"
tmp=$(mktemp -d)
export PGPORT=54624 PGHOST=127.0.0.1 PGUSER=postgres PGPASSWORD="$(openssl rand -hex 24)"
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
git archive df7e8750275244676c248673e80d807457b01110 db tests/operations.check.mjs | tar -x -C "$tmp"
ln -s "$PWD/node_modules" "$tmp/node_modules"
node "$tmp/db/migrate.mjs"
node --test "$tmp/tests/operations.check.mjs"
before(){
 psql -XAt -v ON_ERROR_STOP=1 -d postgres <<'SQL'
select to_jsonb(g) from studio.objectives g order by id;
select to_jsonb(t) from studio.tasks t order by id;
select to_jsonb(m) from studio.office_memberships m order by id;
select to_jsonb(l) from studio.ledger l order by id;
select to_jsonb(a) from studio.audit a order by id;
SQL
}
before >"$tmp/base"
pg_dump -Fc -f "$tmp/old" postgres
createdb failure
pg_restore -1 -d failure "$tmp/old"
psql -X -d failure -c "create table studio.planning_runs(dummy int)"
if ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/failure" node db/migrate.mjs >"$tmp/error" 2>&1;then exit 1;fi
grep -q planning_runs "$tmp/error"
test "$(psql -XAt -d failure -c 'select max(version) from public.studio_migrations')" = 20
# Exercise the 021 -> 022 boundary with the original 020 rows still present.
mkdir "$tmp/prior"
git archive 0c9ca24db85f56c24e6befcf39e5a0600c179368 db | tar -x -C "$tmp/prior"
node "$tmp/prior/db/migrate.mjs"
before | cmp - "$tmp/base"
mkdir "$tmp/prior23"
git archive 4a6465cc4e9dd790c461c379e1239bdba59d3110 db | tar -x -C "$tmp/prior23"
node "$tmp/prior23/db/migrate.mjs"
createdb -T postgres collision
psql -X -v ON_ERROR_STOP=1 -d collision -c 'create table studio.execution_slot(dummy int)'
if ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/collision" node db/migrate.mjs >"$tmp/ddl" 2>&1;then exit 1;fi
grep -q execution_slot "$tmp/ddl"
test "$(psql -XAt -d collision -c "select max(version), to_regclass('studio.execution_runs') is null from public.studio_migrations")" = '22|t'
node db/migrate.mjs
node db/migrate.mjs
before | cmp - "$tmp/base"
export LAB_EMAIL="lab-$(openssl rand -hex 8)@example.org" LAB_PASSWORD="$(openssl rand -hex 20)"
env -u ADMIN_DATABASE_URL -u LAB_PASSWORD -u PGPASSWORD node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3213 >"$tmp/logweb" 2>&1 &
web=$!
curl -fsS --retry-connrefused --retry 6 http://127.0.0.1:3213/storefront >/dev/null
kill -0 "$web"
node tests/real-planner.mjs
kill "$web"
wait "$web" || true
unset web OLLAMA_MODEL
if [[ ${EXECUTE_LOCAL:-} == yes ]];then
  env -u ADMIN_DATABASE_URL -u LAB_PASSWORD -u PGPASSWORD OLLAMA_MODEL=qwen2.5:1.5b node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3213 >"$tmp/logweb" 2>&1 &
  web=$!
  curl -fsS --retry-connrefused --retry 6 http://127.0.0.1:3213/storefront >/dev/null
  node tests/real-execution.mjs
  kill "$web"
  wait "$web" || true
  unset web
fi
pg_dump -Fc -f "$tmp/after" postgres
createdb restored
pg_restore -1 -d restored "$tmp/after"
for name in postgres restored;do
 psql -XAt -v ON_ERROR_STOP=1 -d "$name" >"$tmp/$name.state" <<'SQL'
select to_jsonb(g) from studio.objectives g order by id;
select to_jsonb(e) from studio.execution_runs e order by id;
select to_jsonb(r) from studio.planning_runs r order by id;
select to_jsonb(t) from studio.tasks t order by id;
select to_jsonb(a) from studio.audit a order by id;
SQL
done
cmp "$tmp/postgres.state" "$tmp/restored.state"
psql -X -v ON_ERROR_STOP=1 -d restored -c 'delete from studio.sessions'
psql -X -v ON_ERROR_STOP=1 -d restored -c 'revoke execute on function studio.execute_step(uuid,uuid,int,uuid,text,jsonb) from studio_app; revoke execute on function studio.planning(uuid,uuid,int,uuid,text,jsonb) from studio_app'
DATABASE_URL="${DATABASE_URL%/*}/restored" node --input-type=module <<'NODE'
import {Client} from "pg";
import assert from "node:assert/strict";
const c=new Client({connectionString:process.env.DATABASE_URL});
await c.connect();
try{
 await c.query("select set_config('studio.token',studio.authenticate($1,$2),false)",[process.env.LAB_EMAIL,process.env.LAB_PASSWORD]);
 const {rows:[g]}=await c.query("select * from studio.objectives where plan_version=2");
 assert.equal(g.state,"ready");
 for(const [i,op] of ["start","submit","accept"].entries()){
  await c.query("select studio.advance_objective($1,$2,$3,$4,$5)",[g.office_id,g.id,g.version+i,op,"Nháp thủ công"]);
 }
 assert.equal((await c.query("select state from studio.objectives where id=$1",[g.id])).rows[0].state,"done");
 console.log("020 -> 021 -> 022 -> 023, khôi phục và hoàn tất thủ công khi tắt AI đạt");
}finally{await c.end()}
NODE
