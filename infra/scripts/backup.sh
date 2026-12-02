#!/usr/bin/env bash
# Nightly backup: PostgreSQL dump + public and private media. Keeps BACKUP_KEEP_DAYS days (default 14).
set -euo pipefail
cd "$(dirname "$0")/.."
dir=${BACKUP_DIR:-/var/backups/homeplus}
keep=${BACKUP_KEEP_DAYS:-14}
stamp=$(date -u +%F-%H%M)
mkdir -p "$dir"
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "$dir/db-$stamp.sql.gz.part"
mv "$dir/db-$stamp.sql.gz.part" "$dir/db-$stamp.sql.gz"
docker compose exec -T backend tar czf - -C /app media private_media > "$dir/media-$stamp.tar.gz.part"
mv "$dir/media-$stamp.tar.gz.part" "$dir/media-$stamp.tar.gz"
find "$dir" -type f \( -name 'db-*.gz' -o -name 'media-*.gz' \) -mtime +"$keep" -delete
echo "backup ok: $stamp"
