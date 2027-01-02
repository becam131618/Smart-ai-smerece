#!/usr/bin/env bash
# Chỉ dùng cụm PostgreSQL mới và phản hồi dịch vụ cục bộ.
set -euo pipefail
cd "$(dirname "$0")/../studio"
tmp=$(mktemp -d)
port=54612
if [[ ${1:-} == --prices-lab || ${1:-} == --signals-lab || ${1:-} == --scout-lab ]];then port=54619;fi
server=
cleanup() {
  if [[ -n "$server" ]]; then kill "$server" 2>/dev/null || true; fi
  if [[ -f "$tmp/db/postmaster.pid" ]]; then
    pg_ctl -D "$tmp/db" -m fast -w stop || return 1
  fi
  rm -rf -- "$tmp"
}
trap cleanup EXIT
pw=$(openssl rand -hex 24)
printf '%s\n' "$pw" > "$tmp/pw"
initdb -D "$tmp/db" -U postgres --auth=scram-sha-256 --pwfile="$tmp/pw" -E UTF8 --locale=C
pg_ctl -D "$tmp/db" -o "-k $tmp -h 127.0.0.1 -p $port" -l "$tmp/pg.log" -w start
export ADMIN_DATABASE_URL="postgresql://postgres:$pw@127.0.0.1:$port/postgres"
export DATABASE_URL="postgresql://studio_app:$(openssl rand -hex 24)@127.0.0.1:$port/postgres"
export STUDIO_TEST_DB=isolated
pnpm run migrate
pnpm run migrate
# Optional isolated live probe. CI never invokes this branch.
if [[ ${1:-} == --prices-lab || ${1:-} == --signals-lab || ${1:-} == --scout-lab ]]; then
  env -u ADMIN_DATABASE_URL node --use-env-proxy node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3219 &
  server=$!
  curl -fsS --retry-connrefused --retry 6 http://127.0.0.1:3219/storefront >/dev/null
  kill -0 "$server"
  node tests/live-prices.mjs "$1"
  exit 0
fi
pnpm test
env -u ADMIN_DATABASE_URL node --import ./tests/market-fixture.mjs node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3210 &
server=$!
curl -fsS --retry-connrefused --retry 6 http://127.0.0.1:3210/storefront >/dev/null
kill -0 "$server"
CHECK_DISCOVERY=yes pnpm run test:browser
