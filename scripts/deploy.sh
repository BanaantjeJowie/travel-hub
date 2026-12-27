#!/bin/bash
# Deploy the current working tree to the prod or dev stack on the Docker host.
# Usage: bash scripts/deploy.sh prod|dev
# Runs from a local checkout; uses the SSH alias bananafin-kh (override with SSH_HOST).
set -euo pipefail

ENV="${1:-}"
case "$ENV" in
  prod) REMOTE_DIR="travel-hub"; COMPOSE_FILE="docker-compose.yml"; HEALTH_URL="http://127.0.0.1:3100/api/health"; BACKUP=1 ;;
  dev)  REMOTE_DIR="travel-hub-dev"; COMPOSE_FILE="docker-compose.dev.yml"; HEALTH_URL="http://127.0.0.1:3200/api/health"; BACKUP=0 ;;
  *) echo "Usage: $0 prod|dev" >&2; exit 2 ;;
esac

SSH_HOST="${SSH_HOST:-bananafin-kh}"
ROOT=$(cd "$(dirname "$0")/.." && pwd)
STAMP=$(date +%Y%m%d-%H%M%S)
TARBALL="/tmp/travel-hub-$ENV-$STAMP.tar.gz"

cd "$ROOT"
npm run typecheck
npm test

tar --exclude=node_modules --exclude=.next --exclude=storage --exclude=.git --exclude=.env \
  --exclude='.env.*' --exclude=tsconfig.tsbuildinfo --exclude=screenshots --exclude=.agents \
  --exclude=scripts/_preview --exclude='*.tar.gz' -czf "$TARBALL" .

scp -q "$TARBALL" "$SSH_HOST:~/$REMOTE_DIR/travel-hub-src.tar.gz"

ssh "$SSH_HOST" "set -e
cd ~/$REMOTE_DIR
if [ '$BACKUP' = '1' ]; then
  mkdir -p ~/backups
  docker compose -f $COMPOSE_FILE exec -T db pg_dump -U travelhub travelhub | gzip > ~/backups/travelhub-db-$STAMP.sql.gz
  tar --exclude=node_modules --exclude=.next --exclude=storage --exclude='*.tar.gz' -czf ~/backups/travel-hub-src-$STAMP.tar.gz .
fi
tar -xzf travel-hub-src.tar.gz
docker compose -f $COMPOSE_FILE build app 2>&1 | tail -3
docker compose -f $COMPOSE_FILE up -d app
for i in \$(seq 1 30); do
  sleep 3
  code=\$(curl -s -o /dev/null -w '%{http_code}' $HEALTH_URL || true)
  [ \"\$code\" = \"200\" ] && break
done
echo \"$ENV health: \$code\"
docker compose -f $COMPOSE_FILE ps --format '{{.Name}} {{.Status}}'
"
rm -f "$TARBALL"
