#!/usr/bin/env bash
# Run only against a fresh, private PostgreSQL instance. No Supabase credentials.
set -euo pipefail
cd "$(dirname "$0")/../.."
export PATH="$(pg_config --bindir):$PATH"
temp="$(mktemp -d /tmp/por-onde-imos-pg.XXXXXXXX)"
trap 'if [[ -f "$temp/data/postmaster.pid" ]]; then pg_ctl -D "$temp/data" -m fast -w stop >/dev/null || exit 1; fi; rm -rf -- "$temp"' EXIT
initdb --no-locale -E UTF8 --auth-local=trust --auth-host=reject -D "$temp/data" >/dev/null
pg_ctl -D "$temp/data" -o "-p 5432 -c listen_addresses='' -c unix_socket_directories='$temp'" -l "$temp/log" -w start >/dev/null
unset PGSERVICE PGSERVICEFILE PGHOSTADDR PGOPTIONS
export PGHOST="$temp" PGDATABASE=postgres PGUSER="$(id -un)" PGPORT=5432
node scripts/por-onde-imos/rules.mjs --verify > "$temp/verify.sql"
node scripts/por-onde-imos/fixtures.mjs > "$temp/examples.sql"
psql -X -1 -q -v ON_ERROR_STOP=1 -f scripts/como-chegar/fixtures.sql \
  -f supabase/migrations/*_por_onde_imos_monthly_championship.sql \
  -f supabase/migrations/*_por_onde_imos_pelerinaxes.sql \
  -f supabase/migrations/*_por_onde_imos_error_limit.sql \
  -f "$temp/verify.sql" \
  -c 'savepoint tests;create temp table samples(data jsonb);' -f "$temp/examples.sql" \
  -f scripts/por-onde-imos/test-postgres.sql -c 'rollback to tests;'
if [[ -n "${ROTAS_SITE:-}" ]]; then node scripts/por-onde-imos/browser.cjs; fi
