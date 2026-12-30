#!/usr/bin/env bash
# Temporary cluster and private trust store. No production environment required.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../studio"
tmp=$(mktemp -d)
export PGPORT=54620 PGHOST=127.0.0.1 PGUSER=postgres PGPASSWORD="$(openssl rand -hex 24)"
stop(){
  if [[ -n ${web:-} ]]; then kill "$web" 2>/dev/null || true; wait "$web" || true; unset web; fi
}
cleanup(){
  stop
  if [[ -f "$tmp/db/postmaster.pid" ]]; then pg_ctl -D "$tmp/db" -m fast -w stop || return 1; fi
  rm -rf -- "$tmp"
}
trap cleanup EXIT
printf '%s\n' "$PGPASSWORD" >"$tmp/pw"
initdb -D "$tmp/db" -U postgres --auth=scram-sha-256 --pwfile="$tmp/pw" -E UTF8 --locale=C >/dev/null
pg_ctl -D "$tmp/db" -o "-k $tmp -h 127.0.0.1 -p $PGPORT" -l "$tmp/log" -w start
export DATABASE_URL="postgresql://studio_app:$(openssl rand -hex 24)@$PGHOST:$PGPORT/postgres"
export ADMIN_DATABASE_URL="postgresql://postgres:$PGPASSWORD@$PGHOST:$PGPORT/postgres"
node db/migrate.mjs
unset STUDIO_TEST_DB AUTH_BRIDGE_URL STUDIO_LAB_SCOPE
export STUDIO_AUTH=local LAB_DIR="$tmp" HOME="$tmp" XDG_DATA_HOME="$tmp/.local/share"
(
 cd "$tmp"
 openssl req -x509 -newkey rsa:2048 -nodes -days 1 -keyout ca.key -out ca.pem -subj /CN=StudioTestCA -addext basicConstraints=critical,CA:true
 openssl req -newkey rsa:2048 -nodes -keyout key -out csr -subj /CN=127.0.0.1
 printf 'subjectAltName=IP:127.0.0.1\nextendedKeyUsage=serverAuth\nbasicConstraints=CA:false\n' > ext
 openssl x509 -req -in csr -CA ca.pem -CAkey ca.key -CAcreateserial -days 1 -out cert -extfile ext
) 2>"$tmp/openssl"
for dir in "$tmp/.pki/nssdb" "$tmp/.local/share/pki/nssdb"; do
 mkdir -p "$dir"
 certutil -d "sql:$dir" -N --empty-password
 certutil -d "sql:$dir" -A -t 'C,,' -n StudioTestCA -i "$tmp/ca.pem"
done
for phase in cold restart; do
 start=$(date +%s%3N)
 env -u ADMIN_DATABASE_URL -u PGPASSWORD PHASE="$phase" NODE_ENV=production node tests/tls-proxy.mjs >"$tmp/server" 2>&1 &
 web=$!
 for i in {1..120}; do
   kill -0 "$web"
   if curl --cacert "$tmp/ca.pem" -fs https://127.0.0.1:54443/storefront >/dev/null; then break; fi
   sleep .25
 done
 kill -0 "$web"
 echo "$phase ready ms $(( $(date +%s%3N)-start ))"
 curl --cacert "$tmp/ca.pem" -fs https://127.0.0.1:54443/storefront >/dev/null
 for header in 'Host: example.invalid' 'X-Forwarded-Host: example.invalid' 'Forwarded: host=example.invalid'; do
   test "$(curl --cacert "$tmp/ca.pem" -s -H "$header" -o /dev/null -w '%{http_code}' https://127.0.0.1:54443/office)" = 400
 done
 test "$(curl -s --unix-socket "$tmp/web-$phase" -o /dev/null -w '%{http_code}' http://localhost/office)" = 403
 NODE_EXTRA_CA_CERTS="$tmp/ca.pem" node tests/foundation.mjs "$phase"
 ps -p "$web" -o etime,pcpu,rss
 psql -XAt -d postgres -c "select count(*) from pg_stat_activity where usename='studio_app'"
 stop
done
