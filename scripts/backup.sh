#!/bin/bash
# Backup Travel Hub production database and media volume on the Docker host.
# Usage (on the host): bash scripts/backup.sh
# Keeps the last KEEP_DAYS days (default 14). Writes to ~/backups by default.
set -euo pipefail

PROD_DIR="${PROD_DIR:-$HOME/travel-hub}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
COMPOSE=(docker compose -f "$PROD_DIR/docker-compose.yml")

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
STAMP=$(date +%Y%m%d-%H%M%S)

echo "[$(date -Iseconds)] starting backup"
"${COMPOSE[@]}" exec -T db pg_dump -U travelhub --no-owner travelhub | gzip > "$BACKUP_DIR/travelhub-db-$STAMP.sql.gz"
chmod 600 "$BACKUP_DIR/travelhub-db-$STAMP.sql.gz"

MEDIA_VOL=$(docker volume ls -q --filter label=com.docker.compose.project=travel-hub --filter label=com.docker.compose.volume=travelhub_media)
if [ -z "$MEDIA_VOL" ]; then
  echo "Media volume not found" >&2
  exit 1
fi
docker run --rm -v "$MEDIA_VOL":/from:ro alpine tar -czf - -C /from . > "$BACKUP_DIR/travelhub-media-$STAMP.tar.gz"
chmod 600 "$BACKUP_DIR/travelhub-media-$STAMP.tar.gz"

# Retention
find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'travelhub-db-*.sql.gz' -o -name 'travelhub-media-*.tar.gz' \) -mtime +"$KEEP_DAYS" -delete

echo "[$(date -Iseconds)] backup done: db=$(du -h "$BACKUP_DIR/travelhub-db-$STAMP.sql.gz" | cut -f1) media=$(du -h "$BACKUP_DIR/travelhub-media-$STAMP.tar.gz" | cut -f1)"
