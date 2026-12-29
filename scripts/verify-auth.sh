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
  kill ${authpid:-} ${mailpid:-} ${webpid:-} 2>/dev/null || true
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
(
 cd "$(dirname "$AUTH_BIN")/../etc/auth"
 export GOTRUE_DB_DRIVER=postgres DATABASE_URL="postgres://lab_auth:$pw@$PGHOST:$PGPORT/authlab?sslmode=disable"
 export GOTRUE_DB_DATABASE_URL="$DATABASE_URL" GOTRUE_JWT_SECRET="$(openssl rand -hex 40)" GOTRUE_JWT_EXP=600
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
