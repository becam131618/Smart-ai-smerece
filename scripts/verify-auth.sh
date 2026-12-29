#!/usr/bin/env bash
# Chạy từ gốc repository. Chỉ sao lưu cụm tự tạo có dữ liệu thử.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../studio"
tmp=$(mktemp -d)
export PGPORT=54618 PGHOST=127.0.0.1 PGUSER=postgres PGPASSWORD="$(openssl rand -hex 24)"
cleanup() {
  if [[ -f "$tmp/db/postmaster.pid" ]]; then
    pg_ctl -D "$tmp/db" -m fast -w stop || return 1
  fi
  kill ${templatepid:-} ${authpid:-} ${mailpid:-} ${webpid:-} 2>/dev/null || true
  rm -rf -- "$tmp"
}
trap cleanup EXIT
printf '%s\n' "$PGPASSWORD" > "$tmp/pw"
initdb -D "$tmp/db" -U postgres --auth=scram-sha-256 --pwfile="$tmp/pw" -E UTF8 --locale=C
pg_ctl -D "$tmp/db" -o "-k $tmp -h 127.0.0.1 -p $PGPORT" -l "$tmp/log" -w start
export STUDIO_TEST_DB=isolated
export ADMIN_DATABASE_URL="postgresql://postgres:$PGPASSWORD@$PGHOST:$PGPORT/postgres"
export DATABASE_URL="postgresql://studio_app:$(openssl rand -hex 24)@$PGHOST:$PGPORT/postgres"
: "${AUTH_BIN:?GoTrue binary}" "${MAIL_BIN:?Mailpit binary}"
pnpm run migrate
createdb authlab
export AUTH_BRIDGE_URL="postgresql://studio_bridge:$(openssl rand -hex 24)@$PGHOST:$PGPORT/postgres"
pw=$(openssl rand -hex 24)
psql -X -d authlab -v ON_ERROR_STOP=1 <<SQL
create role lab_auth login password '$pw';
create schema auth authorization lab_auth;
alter role lab_auth set search_path=auth,public;
create role studio_bridge login password '$(echo "$AUTH_BRIDGE_URL"|cut -d: -f3|cut -d@ -f1)';
SQL
psql -X -d postgres -v ON_ERROR_STOP=1 -c 'grant usage on schema studio to studio_bridge;grant execute on function studio.exchange_identity(uuid) to studio_bridge'
env -u PGPASSWORD -u DATABASE_URL -u ADMIN_DATABASE_URL -u AUTH_BRIDGE_URL "$MAIL_BIN" --listen 127.0.0.1:58025 --smtp 127.0.0.1:51025 >"$tmp/mail" 2>&1 &
mailpid=$!
export STUDIO_AUTH=supabase-lab
env -u PGPASSWORD -u DATABASE_URL -u ADMIN_DATABASE_URL -u AUTH_BRIDGE_URL node tests/mail-template.mjs &
templatepid=$!
export GOTRUE_MAILER_TEMPLATES_CONFIRMATION=http://127.0.0.1:58333/confirm
export GOTRUE_MAILER_TEMPLATES_RECOVERY=http://127.0.0.1:58333/recover
(
 cd "$(dirname "$AUTH_BIN")/../etc/auth"
 export GOTRUE_DB_DRIVER=postgres DATABASE_URL="postgres://lab_auth:$pw@$PGHOST:$PGPORT/authlab?sslmode=disable"
 export GOTRUE_DB_DATABASE_URL="$DATABASE_URL" GOTRUE_JWT_SECRET="$(openssl rand -hex 40)" GOTRUE_JWT_EXP=120 GOTRUE_MFA_TOTP_ENROLL_ENABLED=true GOTRUE_MFA_TOTP_VERIFY_ENABLED=true
 export GOTRUE_API_HOST=127.0.0.1 GOTRUE_API_PORT=59999 API_EXTERNAL_URL=http://127.0.0.1:59999 GOTRUE_SITE_URL=http://127.0.0.1:3211
 export GOTRUE_SMTP_HOST=127.0.0.1 GOTRUE_SMTP_PORT=51025 GOTRUE_SMTP_ADMIN_EMAIL=lab@example.org GOTRUE_MAILER_AUTOCONFIRM=false
 export GOTRUE_EXTERNAL_EMAIL_ENABLED=true GOTRUE_SMTP_MAX_FREQUENCY=2s GOTRUE_RATE_LIMIT_EMAIL_SENT=20
 unset ADMIN_DATABASE_URL PGPASSWORD AUTH_BRIDGE_URL
 exec "$AUTH_BIN"
) >"$tmp/gotrue" 2>&1 &
authpid=$!
sleep 2
kill -0 "$authpid" "$mailpid"
curl -fsS --retry-connrefused --retry 5 http://127.0.0.1:59999/health
env -u ADMIN_DATABASE_URL -u PGPASSWORD node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3211 >"$tmp/web" 2>&1 &
webpid=$!
curl -fsS --retry-connrefused --retry 5 http://127.0.0.1:3211/storefront >/dev/null
kill -0 "$webpid"
node tests/auth-lab.mjs
# Freeze both writers before taking the pair. No other client shares this temporary cluster.
kill "$webpid" "$authpid"
wait "$webpid" || true
wait "$authpid" || true
unset webpid authpid
unset STUDIO_AUTH AUTH_BRIDGE_URL
test "$(psql -XAt -d postgres -c "select count(*) from pg_stat_activity where backend_type='client backend' and pid<>pg_backend_pid()")" = 0
snapshot() {
  psql -XAt -v ON_ERROR_STOP=1 -d "$1" <<'SQL'
select to_jsonb(a) from studio.accounts a order by id;
select * from studio.offices order by id;
select * from studio.auth_links order by subject;
select * from studio.office_memberships order by id;
select * from studio.tasks order by id;
select * from studio.audit order by id;
select * from studio.link_events order by id;
select * from studio.ledger order by id;
select sum(amount) from studio.ledger;
select count(*) from pg_constraint where connamespace='studio'::regnamespace and contype='f' and convalidated;
select tablename,policyname from pg_policies where schemaname='studio' order by 1,2;
SQL
}
psql -XAt -d authlab -c 'select id from auth.users order by id' >"$tmp/ids"
for db in authlab postgres; do
  pg_dump -Fc -f "$tmp/$db" "$db"
  createdb -T template0 "copy_$db"
  pg_restore --exit-on-error -1 -d "copy_$db" "$tmp/$db"
done
snapshot postgres >"$tmp/state"
snapshot copy_postgres | cmp - "$tmp/state"
psql -XAt -d copy_authlab -c 'select id from auth.users order by id' | cmp - "$tmp/ids"
psql -XAt -d copy_postgres -c 'select subject from studio.auth_links where revoked_at is null' >"$tmp/links"
test -s "$tmp/links"
while read -r subject; do grep -Fxq "$subject" "$tmp/ids" || exit 1; done <"$tmp/links"
# Copies remain offline. Never boot a service using restored sessions or the original signing key.
psql -X -v ON_ERROR_STOP=1 -d copy_authlab -c 'delete from auth.refresh_tokens;delete from auth.sessions'
psql -X -v ON_ERROR_STOP=1 -d copy_postgres -c 'delete from studio.sessions'
# Simulate committed changes followed by a failed transaction and an in-place provider rollback.
psql -X -v ON_ERROR_STOP=1 -d postgres <<'SQL'
begin;
select a.account_id actor, m.office_id tenant from studio.auth_links a join studio.office_memberships m using(account_id)
where m.role='workspace_owner' and m.status='active' limit 1 \gset
insert into studio.tasks(office_id,title) values(:'tenant','Sau snapshot') returning id task \gset
insert into studio.ledger(task_id,office_id,actor,kind,amount,day,note)
values(:'task',:'tenant',:'actor','income',123,current_date,'Lab');
update studio.office_memberships set status='disabled' where account_id=:'actor' and status='revoked';
insert into studio.audit(actor,office_id,event) values(:'actor',:'tenant','Lab rollback');
commit;
begin;
update studio.tasks set title='Không lưu' where id=:'task';
rollback;
SQL
snapshot postgres >"$tmp/latest"
if cmp -s "$tmp/latest" "$tmp/state"; then exit 1; fi
psql -X -v ON_ERROR_STOP=1 -d postgres -c 'revoke execute on function studio.exchange_identity(uuid) from studio_bridge;delete from studio.sessions'
snapshot postgres | cmp - "$tmp/latest"
test "$(psql -XAt -d postgres -c 'select sum(amount) from studio.ledger')" = 123
echo "Pair restored offline, sessions purged, latest Studio state preserved"
