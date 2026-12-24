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
3. `docker compose up -d app`
4. Hub Owner aanmaken (zie `scripts/seed-owner.sql` of `npm run db:seed`).

## Updates

```bash
cd ~/travel-hub
docker compose build app
docker compose up -d app
```

## Volumes

- `travelhub_db` — PostgreSQL-data
- `travelhub_media` — originele media en varianten
