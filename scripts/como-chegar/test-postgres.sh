#!/usr/bin/env bash
# Run only against a fresh, private PostgreSQL instance. No Supabase credentials.
set -euo pipefail
cd "$(dirname "$0")/../.."
export PATH="$(pg_config --bindir):$PATH"
temp="$(mktemp -d /tmp/como-chegar-pg.XXXXXXXX)"
trap 'if [[ -f "$temp/data/postmaster.pid" ]]; then pg_ctl -D "$temp/data" -m fast -w stop >/dev/null || exit 1; fi; rm -rf -- "$temp"' EXIT
initdb --no-locale -E UTF8 --auth-local=trust --auth-host=reject -D "$temp/data" >/dev/null
pg_ctl -D "$temp/data" -o "-p 5432 -c listen_addresses='' -c unix_socket_directories='$temp'" -l "$temp/log" -w start >/dev/null
unset PGSERVICE PGSERVICEFILE PGHOSTADDR PGOPTIONS
export PGHOST="$temp" PGDATABASE=postgres PGUSER="$(id -un)" PGPORT=5432
psql -X -1 -q -v ON_ERROR_STOP=1 -f scripts/como-chegar/fixtures.sql \
  -f supabase/migrations/*_como_chegar_monthly_championship.sql \
  -c 'savepoint old_rules' \
  -f scripts/como-chegar/old-boards.sql \
  -f supabase/migrations/*_como_chegar_connected_routes.sql \
  -f scripts/como-chegar/test-connected.sql \
  -c 'rollback to savepoint old_rules' \
  -f supabase/migrations/*_como_chegar_connected_routes.sql \
  -f scripts/como-chegar/test-postgres.sql
