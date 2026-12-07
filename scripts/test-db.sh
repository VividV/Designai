#!/usr/bin/env bash
# Spins up a throwaway local PostgreSQL, applies the Supabase shim plus every
# migration in order, then runs the database integration tests (RLS etc).
# Usage: npm run test:db   (requires PostgreSQL 15+ binaries on PATH or in /usr/lib/postgresql)
set -euo pipefail

PG_BIN="${PG_BIN:-$(dirname "$(command -v pg_ctl 2>/dev/null || ls -d /usr/lib/postgresql/*/bin/pg_ctl | sort -V | tail -1)")}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DATA_DIR="$(mktemp -d)"
PORT="${TEST_DB_PORT:-54329}"
SOCK_DIR="$DATA_DIR"
RUN_AS=()
if [ "$(id -u)" = "0" ]; then
  chown -R postgres "$DATA_DIR" 2>/dev/null || true
  RUN_AS=(runuser -u postgres --)
fi

cleanup() {
  "${RUN_AS[@]}" "$PG_BIN/pg_ctl" -D "$DATA_DIR" stop -m immediate >/dev/null 2>&1 || true
  rm -rf "$DATA_DIR"
}
trap cleanup EXIT

"${RUN_AS[@]}" "$PG_BIN/initdb" -D "$DATA_DIR" -U postgres -A trust >/dev/null
"${RUN_AS[@]}" "$PG_BIN/pg_ctl" -D "$DATA_DIR" -o "-p $PORT -k $SOCK_DIR -c listen_addresses=''" -w start >/dev/null

PSQL=(psql -h "$SOCK_DIR" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f "$ROOT/supabase/tests/supabase-shim.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "→ applying $(basename "$f")"
  "${PSQL[@]}" -f "$f"
done
for f in "$ROOT"/supabase/seed/*.sql; do
  [ -e "$f" ] || continue
  echo "→ seeding $(basename "$f") (twice, to prove it is idempotent)"
  "${PSQL[@]}" -f "$f"
  "${PSQL[@]}" -f "$f"
done

export TEST_DATABASE_URL="postgresql://postgres@localhost/postgres?host=$SOCK_DIR&port=$PORT"
cd "$ROOT"
npx vitest run tests/db "$@"
