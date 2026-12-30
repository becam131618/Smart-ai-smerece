#!/usr/bin/env bash
# Chạy từ gốc repository. Chỉ sao lưu cụm tự tạo có dữ liệu thử.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../studio"
tmp=$(mktemp -d)
export PGPORT=54615 PGHOST=127.0.0.1 PGUSER=postgres PGPASSWORD="$(openssl rand -hex 24)"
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
base=22750c8cca15427da60530b837fac8900676227c
git archive "$base" db tests/isolation.check.mjs tests/rls.check.mjs | tar -x -C "$tmp"
ln -s "$PWD/node_modules" "$tmp/node_modules"
node "$tmp/db/migrate.mjs"
node --test "$tmp/tests/isolation.check.mjs"
# Known random credential held only in memory, including across migration.
export TEST_ACCESS="$(openssl rand -hex 24)"
login() {
  node --input-type=module <<'NODE'
import {Client} from 'pg';
import assert from 'node:assert/strict';
const c = new Client({connectionString:process.env.DATABASE_URL});
await c.connect();
try {
 const {rows:[r]}=await c.query("select studio.authenticate($1,$2,$3) is not null ok",
  ["legacy@example.org",process.env.TEST_ACCESS,process.env.NEW_OFFICE||null]);
 assert.ok(r.ok);
} finally {await c.end()}
NODE
}
NEW_OFFICE=Legacy login
snapshot() {
 psql -XAt -v ON_ERROR_STOP=1 -d "$1" <<'SQL'
select enabled,id,email,password_hash,office_id,role from studio.accounts order by id;
select id,name,enabled,task_limit,created_at from studio.offices order by id;
select * from studio.office_memberships order by id;
-- Legacy rows must remain identical and never become directed.
select ('{"directed":false}'::jsonb || to_jsonb(t)) from studio.tasks t order by id;
select * from studio.ledger order by id;
select * from studio.audit order by id;
select sum(amount) from studio.ledger;
SQL
}
snapshot postgres > "$tmp/before"
pg_dump -Fc -f "$tmp/base" postgres
for name in failed fallback; do
 createdb -T template0 "$name"
 pg_restore -1 -d "$name" "$tmp/base"
done
psql -X -v ON_ERROR_STOP=1 -d failed -c "create table studio.auth_limits(dummy int)"
if ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/failed" node db/migrate.mjs >"$tmp/error" 2>&1; then exit 1; fi
grep -q auth_limits "$tmp/error"
test "$(psql -XAt -d failed -c "select count(*),to_regclass('studio.auth_links') is null from public.studio_migrations")" = '15|t'
echo 'Lỗi giữa migration đã rollback DDL và checksum'
node db/migrate.mjs
node db/migrate.mjs
snapshot postgres | cmp - "$tmp/before"
snapshot fallback | cmp - "$tmp/before"
# No old bearer token is carried into a reopened service.
psql -X -v ON_ERROR_STOP=1 -d fallback -c 'delete from studio.sessions'
export ADMIN_DATABASE_URL="${ADMIN_DATABASE_URL%/*}/fallback"
export DATABASE_URL="${DATABASE_URL%/*}/fallback"
node "$tmp/db/migrate.mjs"
login
node --test "$tmp/tests/rls.check.mjs"
