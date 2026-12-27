#!/bin/bash
# Copies the production database and media volume into the development stack.
# Run on the Docker host. Production is only read, never modified.
set -euo pipefail

PROD_DIR="${PROD_DIR:-$HOME/travel-hub}"
DEV_DIR="${DEV_DIR:-$HOME/travel-hub-dev}"

prod_compose() { docker compose -f "$PROD_DIR/docker-compose.yml" "$@"; }
dev_compose() { docker compose -f "$DEV_DIR/docker-compose.dev.yml" "$@"; }

echo "Starting dev database..."
dev_compose up -d db >/dev/null
until dev_compose exec -T db pg_isready -U travelhub -d travelhub >/dev/null 2>&1; do sleep 2; done

echo "Resetting dev database..."
dev_compose exec -T db psql -U travelhub -d travelhub -q -c 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;' >/dev/null

echo "Copying production database..."
prod_compose exec -T db pg_dump -U travelhub --no-owner travelhub | dev_compose exec -T db psql -q -U travelhub -d travelhub >/dev/null

echo "Copying production media volume..."
PROD_MEDIA=$(docker volume ls -q --filter label=com.docker.compose.project=travel-hub --filter label=com.docker.compose.volume=travelhub_media)
DEV_MEDIA=$(docker volume ls -q --filter label=com.docker.compose.project=travelhub-dev --filter label=com.docker.compose.volume=travelhub_dev_media)
if [ -z "$PROD_MEDIA" ] || [ -z "$DEV_MEDIA" ]; then
  echo "Could not resolve media volumes (prod='$PROD_MEDIA', dev='$DEV_MEDIA')" >&2
  exit 1
fi
docker run --rm -v "$PROD_MEDIA":/from:ro -v "$DEV_MEDIA":/to alpine sh -c 'rm -rf /to/* /to/.[!.]* 2>/dev/null || true; cd /from && tar -cf - . | tar -xf - -C /to'

echo "Done. Dev database and media now match production."
