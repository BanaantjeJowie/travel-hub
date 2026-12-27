#!/bin/bash
# Finds (and optionally removes) media files on the production media volume that are no
# longer referenced by any database row. Dry-run by default.
# Usage (on the host): bash scripts/cleanup-media.sh [--delete]
set -euo pipefail

PROD_DIR="${PROD_DIR:-$HOME/travel-hub}"
COMPOSE=(docker compose -f "$PROD_DIR/docker-compose.yml")
DELETE="${1:-}"

MEDIA_VOL=$(docker volume ls -q --filter label=com.docker.compose.project=travel-hub --filter label=com.docker.compose.volume=travelhub_media)
if [ -z "$MEDIA_VOL" ]; then
  echo "Media volume not found" >&2
  exit 1
fi

KEYS=$("${COMPOSE[@]}" exec -T db psql -U travelhub -d travelhub -Atc "
  select \"storageKey\" from \"Media\"
  union select \"thumbKey\" from \"Media\" where \"thumbKey\" is not null
  union select \"webKey\" from \"Media\" where \"webKey\" is not null
  union select \"coverKey\" from \"Trip\" where \"coverKey\" is not null
  union select \"avatarKey\" from \"User\" where \"avatarKey\" is not null
  union select \"avatarKey\" from \"Person\" where \"avatarKey\" is not null
  union select 'avatars/' || \"avatarKey\" from \"User\" where false;
" | grep -v '^$' | sort -u)

KNOWN=$(mktemp)
printf '%s\n' "$KEYS" > "$KNOWN"

ORPHANS=$(docker run --rm -v "$MEDIA_VOL":/from:ro alpine sh -c 'cd /from && find . -type f | sed "s|^\./||"' | grep -vxF -f "$KNOWN" || true)
rm -f "$KNOWN"

if [ -z "$ORPHANS" ]; then
  echo "No orphaned media files found."
  exit 0
fi

COUNT=$(printf '%s\n' "$ORPHANS" | wc -l)
echo "$COUNT orphaned file(s):"
printf '%s\n' "$ORPHANS" | head -20

if [ "$DELETE" != "--delete" ]; then
  echo "Dry run. Re-run with --delete to remove these files."
  exit 0
fi

printf '%s\n' "$ORPHANS" | docker run --rm -i -v "$MEDIA_VOL":/to alpine sh -c '
  cd /to
  while IFS= read -r f; do rm -f -- "$f"; done
'
echo "Removed $COUNT orphaned file(s)."
