#!/usr/bin/env bash
# Safe copy of the live database, kept in the volume and outside of it (30 of each).
set -euo pipefail
cd "$(dirname "$0")"
umask 077
KEEP=${BACKUP_DIR:-/opt/backups/tallula}
mkdir -p "$KEEP"
file=$(docker compose -f docker-compose.prod.yml exec -T web node scripts/backup.mjs </dev/null | tail -1)
docker compose -f docker-compose.prod.yml exec -T web cat "$file" </dev/null > "$KEEP/.part"
[[ $(head -c 15 "$KEEP/.part") == "SQLite format 3" ]] || { echo "The copy is not a database." >&2; exit 1; }
mv "$KEEP/.part" "$KEEP/$(basename "$file")"
find "$KEEP" -name 'site-*.db' | sort | head -n -30 | xargs -r rm --
echo "$KEEP/$(basename "$file")"
