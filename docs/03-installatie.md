# Installatie en deployment

## Vereisten

- Docker Engine + Docker Compose v2
- Node.js 22 (alleen voor lokale ontwikkeling)

## Deployment op de docker host

De applicatie staat in `~/travel-hub` op `192.168.0.115`.

```bash
cd ~/travel-hub
docker compose up -d --build
```

## Environment variables

Bestand `~/travel-hub/.env`:

| Variabele | Doel |
|---|---|
| `POSTGRES_USER` | Databasegebruiker |
| `POSTGRES_PASSWORD` | Databasewachtwoord (sterk, niet in Git) |
| `POSTGRES_DB` | Databasenaam |
| `AUTH_SECRET` | Sessie-secret (min. 32 bytes, base64) |
| `AUTH_TRUST_HOST` | `true` achter proxy |
| `NEXTAUTH_URL` | Publieke origin, bv. `http://192.168.0.115:3100` |
| `APP_PORT` | Host-poort voor de webapp (standaard 3100) |
| `MEDIA_ROOT` | Pad in container voor media (`/app/storage`) |

## Eerste keer

1. `docker compose up -d db`
2. Schema toepassen: `docker compose exec -T db psql -U travelhub -d travelhub < init.sql`
   (of `npx prisma migrate deploy` na de migratiebaseline).
3. `docker compose up -d app`
4. Hub Owner aanmaken: `npm run db:seed` met `SEED_OWNER_EMAIL` en `SEED_OWNER_PASSWORD` in
   `.env`, of via `scripts/seed-owner.sql`:
   `docker compose exec -T db psql -U travelhub -d travelhub -v email=owner@travelhub.local -v pw="$SEED_OWNER_PASSWORD" < scripts/seed-owner.sql`.

## Updates

```bash
cd ~/travel-hub
docker compose build app
docker compose up -d app
```

## Ontwikkelomgeving (dev)

Naast productie (`~/travel-hub`, poort 3100) draait op dezelfde host een aparte
ontwikkelomgeving in `~/travel-hub-dev`, op **poort 3200** en alleen bereikbaar via het LAN
(niet via de Cloudflare Tunnel). Ze gebruikt de eigen compose-file
`docker-compose.dev.yml` met aparte volumes `travelhub-dev_travelhub_dev_db` en
`travelhub-dev_travelhub_dev_media` en een eigen `.env` (eigen databasewachtwoord en
`AUTH_SECRET`, `NEXTAUTH_URL=http://192.168.0.115:3200`).

Eenmalig opzetten of opnieuw uitrollen na codewijzigingen:

```bash
cd ~/travel-hub-dev
# broncode bijwerken (vanuit de repo of via tarball)
docker compose -f docker-compose.dev.yml up -d --build
```

Dev als kopie van productie zetten (database + media; productie wordt alleen gelezen):

```bash
cd ~/travel-hub-dev
bash scripts/dev-copy-prod.sh
```

Dit script start de dev-database, maakt het `public`-schema leeg, dumpt de productiedatabase
erin en kopieert de media-volume. Let op: de dev-omgeving bevat daarmee een kopie van de
productiegegevens, inclusief accounts en foto's. Houd ze daarom LAN-only en gebruik geen
echte productiegeheimen in dev.

Voor de shell-smoke tests tegen dev:

```bash
export BASE=http://localhost:3200
export TEST_OWNER_PASSWORD='<wachtwoord van het testaccount in dev>'
export COMPOSE="docker compose -f $HOME/travel-hub-dev/docker-compose.dev.yml"
bash scripts/smoke.sh
```

## Volumes

- `travelhub_db` — PostgreSQL-data (productie)
- `travelhub_media` — originele media en varianten (productie)
- `travelhub-dev_travelhub_dev_db` — PostgreSQL-data (dev)
- `travelhub-dev_travelhub_dev_media` — media (dev)
