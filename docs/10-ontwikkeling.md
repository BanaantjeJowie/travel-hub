# Ontwikkeling

## Repositorystructuur

```
src/
  app/            Next.js routes (publiek, admin, API)
  components/     UI-componenten (o.a. trip-timeline, trip-map, lightbox, theme-toggle, logo-mark)
  lib/            db, auth, rbac, media, storage, validatie, i18n, settings, categories
  types/          TypeScript-aanvullingen
prisma/
  schema.prisma   Datamodel
  seed.ts         Seed-script
scripts/          Hulpscripts (sample-china-trip, demo-trip, demo-cover, screenshots, bookstack)
docs/             Documentatie
```

## Lokaal

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Ontwikkelomgeving

De dev-stack staat op de Docker host in `~/travel-hub-dev` (poort 3200, eigen volumes,
`docker-compose.dev.yml`). Zie `docs/03-installatie.md` voor opzetten, bijwerken en het
kopiëren van productiedata met `scripts/dev-copy-prod.sh`.

## Deployment naar de docker host

De app draait op `bananafin@192.168.0.115` in `~/travel-hub`. Werkwijze:

1. Lokaal bouwen: `npx next build`.
2. Broncode inpakken (zonder `node_modules`, `.next`, `storage`, `.git`, `tsconfig.tsbuildinfo`, `screenshots*`).
3. `scp` naar `~/travel-hub/` op de host.
4. Op de host: `tar -xzf travel-hub-src.tar.gz && docker compose build app && docker compose up -d app`.

## Migraties

Het schema staat in `prisma/schema.prisma`. Sinds de migratiebaseline staat de volledige
beginschema-DDL in `prisma/migrations/00000000000000_init/migration.sql`.

- Nieuwe wijziging lokaal: pas `prisma/schema.prisma` aan en maak een migratie met
  `npx prisma migrate dev --name <naam>` (of `npx prisma migrate diff`).
- Op de bestaande host-database is de baseline al aanwezig; registreer ze eenmalig met
  `npx prisma migrate resolve --applied 00000000000000_init` (of in de container) voordat
  je `prisma migrate deploy` gebruikt.
- Blijf voorlopig het SQL-bestand via `docker compose exec -T db psql -U travelhub -d travelhub < migratie.sql`
  kunnen toepassen als fallback. Gebruik nooit dubbele quotes in inline SQL over SSH; werk
  met een bestand.

## Scripts

- `scripts/sample-china-trip.mjs` — genereert de voorbeeldreis "VIVES China Tech Trip 2027" (23 momenten, SVG→JPEG-afbeeldingen via Sharp, cover). `DRY=1` schrijft previews naar `scripts/_preview/`.
- `scripts/demo-trip.mjs` — oudere demo-generator, bruikbaar als template.
- `scripts/demo-cover.mjs` — genereert de demo-cover.
- `scripts/screenshots.mjs` — Playwright-screenshots van licht/donker (home, reis, reizen, admin).
- `scripts/bookstack.py` — synchroniseert de 13 Nederlandse hoofdstukken én de Engelse handoff-documenten (ARCHITECTURE, DECISIONS, TODO, HANDOFF, AGENTS) naar het BookStack-boek "Travel Hub".
- `scripts/dev-copy-prod.sh` — kopieert de productiedatabase en media-volume naar de dev-stack.
- `scripts/backup.sh` — dagelijkse back-up van database en media (cron op de host).
- `scripts/cleanup-media.sh` — opsporen/opruimen van mediabestanden zonder DB-rij.
- `scripts/deploy.sh prod|dev` — lokaal bouwen/testen, naar de host sturen en gezondheid controleren.
- `scripts/*.sh` — API-rooktests (authz, publicatie, tijdlijn, workflow, revisies). Ze lezen
  `TEST_OWNER_EMAIL` (standaard `owner@travelhub.local`) en vereisen `TEST_OWNER_PASSWORD` in
  de shell; er staan geen wachtwoorden in de repo.
- `scripts/sample-china-trip.mjs`, `demo-trip.mjs`, `demo-cover.mjs`,
  `screenshots.mjs` vereisen `OWNER_PASSWORD` (en optioneel `OWNER_EMAIL`) in de omgeving.

## Tests

`npm test` draait de unittests in `tests/` met de ingebouwde Node-testrunner via `tsx`
(validatie/PATCH-schema's, i18n, categorieën, geocaching). CI draait naast typecheck en
build ook `npm test`.

## UI-kwaliteit controleren

Na wijzigingen aan publieke pagina's:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Optioneel met de Impeccable-skill (vanaf de repo-root, via `sh`):

```bash
sh ~/.hermes/skills/creative/impeccable/scripts/impeccable detect --json http://192.168.0.115:3200/travels/vives-china-2027-itinerary
```

De detector gebruikt een Chromium met `--no-sandbox` (zie `$IMPECCABLE_BROWSER`); bij 0 bevindingen zijn er geen contrast-, tekstgrootte- of hover-layoutproblemen gevonden. De dev-omgeving draait op poort 3200 en is alleen via LAN bereikbaar.
