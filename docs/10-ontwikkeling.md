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
npm run typecheck
npm run build
```

## Deployment naar de docker host

De app draait op `bananafin@192.168.0.115` in `~/travel-hub`. Werkwijze:

1. Lokaal bouwen: `npx next build`.
2. Broncode inpakken (zonder `node_modules`, `.next`, `storage`, `.git`, `tsconfig.tsbuildinfo`, `screenshots*`).
3. `scp` naar `~/travel-hub/` op de host.
4. Op de host: `tar -xzf travel-hub-src.tar.gz && docker compose build app && docker compose up -d app`.

## Migraties

Het schema staat in `prisma/schema.prisma`. Gebruik `npx prisma migrate dev` lokaal of `npx prisma db push` voor een snelle sync. Op de host worden SQL-migraties toegepast via `docker compose exec -T db psql -U travelhub -d travelhub < migratie.sql`.

## Scripts

- `scripts/sample-china-trip.mjs` — genereert de voorbeeldreis "VIVES China Tech Trip 2027" (23 momenten, SVG→JPEG-afbeeldingen via Sharp, cover). `DRY=1` schrijft previews naar `scripts/_preview/`.
- `scripts/demo-trip.mjs` — oudere demo-generator, bruikbaar als template.
- `scripts/demo-cover.mjs` — genereert de demo-cover.
- `scripts/screenshots.mjs` — Playwright-screenshots van licht/donker (home, reis, reizen, admin).
- `scripts/bookstack.py` — synchroniseert `docs/*.md` naar het BookStack-boek "Travel Hub".
- `scripts/*.sh` — API-rooktests (authz, publicatie, tijdlijn, workflow, revisies).
