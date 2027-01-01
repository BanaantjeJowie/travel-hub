![Travel Hub — trips you won't forget](assets/readme/banner.webp)

# Travel Hub

A self-hosted travel journal — your own Polarsteps. Every trip is one page: a single
timeline of moments with photos, a route map, travelers and categories. No tabs, no
separate photo gallery, no clutter.

Built for documenting trips as they happen and keeping them afterwards.

## Screenshots

| Home | Trips |
| --- | --- |
| ![Home page](assets/readme/home.webp) | ![All trips](assets/readme/travels.webp) |
| **Trip page — hero** | **Trip page — route map** |
| ![Trip page hero with cover, stats and introduction](assets/readme/trip-hero.webp) | ![Route map with clickable pins](assets/readme/trip-map.webp) |
| **Trip page — timeline (light)** | **Trip page — timeline (dark)** |
| ![Timeline of moments with photos](assets/readme/trip-timeline.webp) | ![The same timeline in dark mode](assets/readme/trip-dark.webp) |

| People | Mobile |
| --- | --- |
| ![People page](assets/readme/people.webp) | <img src="assets/readme/mobile.webp" alt="Mobile trip view" width="240"> |
| Public profiles of everyone who travelled along. | Responsive down to 390px. |

## Features

- **One timeline per trip** — moments with title, text, date, location, category and media.
- **Route map** — clickable pins jump to the matching moment; the location text jumps back
  to the map. The ghost trail has direction arrows.
- **Categories** — departure, transport, overnight stay, food, sightseeing, activity,
  company visit, end of trip. Each has its own colour and icon, used on the timeline dot,
  the badge and the map pin.
- **Photos and video** — EXIF date and GPS are read on upload and pre-fill the moment.
  Fullscreen lightbox with keyboard navigation.
- **Travelers** — a per-trip list, independent of accounts. Quick-add a name and the person
  is created; travelers can be attached to individual moments.
- **People** — public profiles for everyone who travelled along.
- **Roles** — global (`HUB_OWNER`, `HUB_ADMIN`, `USER`) and per trip (`TRIP_OWNER`,
  `TRIP_ADMIN`, `PUBLISHER`, `PARTICIPANT`).
- **Review workflow** — `DRAFT → PENDING → PUBLISHED | REJECTED`, with revisions for edits
  to already-published content.
- **Permanent trip deletion** — the Hub Owner can permanently delete a trip (with all
  moments, media and files) from the trip settings, protected by a slug confirmation.
- **Account self-service** — signed-in users can update their own name and email and
  change their password (current password required) on `/account`.
- **Linked profile pictures** — when a person profile is linked to a user account, the
  account's profile picture is shown on people pages and in traveler lists; people without
  a linked account show no picture.
- **Discovery & export** — search and filter moments (text, category, traveler), trip stats
  (days, moments, media, countries, cities, route km), a print/PDF view
  (`/travels/[slug]/print`) and GPX download of all located moments.
- **Discord notifications** — Hub Owners configure a Discord webhook in Admin → Site; embeds
  with clickable links are sent for new trips, submitted moments/media, new registrations,
  account requests and permanent trip deletions. The webhook URL is stored server-side and
  never shown publicly.
- **Account requests** — visitors can request an account via `/request-account` (name, email,
  motivation). Requests are rate-limited, stored and managed at `/admin/requests`.
- **Bilingual** — Dutch and English. Visitors switch in the header; the default is a site
  setting.
- **Light and dark theme**, responsive down to 390px, and a built-in quick guide.
- **Self-hosted** — Docker Compose, PostgreSQL, media on a persistent volume.

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 3, CSS custom properties for theming |
| Database | PostgreSQL 16 + Prisma 7 (`@prisma/adapter-pg`) |
| Auth | Auth.js v5 (credentials, JWT sessions) |
| Media | Sharp (thumbnails and web variants), exifr (EXIF/GPS) |
| Map | Leaflet + Esri World Street Map tiles |
| Geocoding | OpenStreetMap Nominatim |
| Deploy | Docker Compose |

All external services are free and keyless: Esri tiles and Nominatim (throttled to 1 req/s
with a 24h cache).

## Getting started

```bash
cp .env.example .env      # fill in POSTGRES_PASSWORD and AUTH_SECRET
npm install
npx prisma generate
npx prisma db push
npm run db:seed           # creates the Hub Owner and a starter trip
npm run dev
```

Open http://localhost:3000.

### Environment

| Variable | Purpose |
|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Database credentials |
| `DATABASE_URL` | Connection string used by Prisma |
| `AUTH_SECRET` | Session signing secret (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | Public URL of the app |
| `APP_PORT` | Host port for the app container (default `3100`) |
| `MEDIA_ROOT` | Where uploaded media is stored |
| `SEED_OWNER_*` | Initial Hub Owner account for `npm run db:seed` |
| `BOOKSTACK_URL` / `BOOKSTACK_TOKEN` | Optional docs sync |

## Deployment

```bash
docker compose up -d --build
```

The app listens on `0.0.0.0:3100` (configurable via `APP_PORT`). PostgreSQL is only
reachable on the internal Docker network. Media lives on the `travelhub_media` volume.

See the project documentation in BookStack for installation, networking, backups, security and troubleshooting.

### Development environment

A separate development stack runs on the same Docker host from `~/travel-hub-dev` on port
3200 (LAN only, never exposed publicly). It has its own database and media volumes and is
seeded as a copy of production:

```bash
cd ~/travel-hub-dev
docker compose -f docker-compose.dev.yml up -d --build
bash scripts/dev-copy-prod.sh   # copies the production DB and media into dev
```

See the Installation chapter in BookStack for details.

## Project structure

```
src/
  app/            Next.js routes (public, admin, API)
  components/     UI components (timeline, map, lightbox, locale, help, …)
  lib/            db, auth, rbac, media, storage, validation, i18n, settings, categories
prisma/
  schema.prisma   Data model
  seed.ts         Seed script
  migrations/     Prisma migration history (baseline)
scripts/          Helper scripts (sample trip, screenshots, docs sync, smoke tests)
tests/            Unit tests (validation, i18n, categories, geocoding)
assets/readme/    README banner and app screenshots (light, dark, mobile)
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint (next/core-web-vitals + TypeScript) |
| `npm test` | Unit tests (Node test runner via tsx) |
| `npm run db:push` | Sync the Prisma schema to the database |
| `npm run db:migrate` | Apply Prisma migrations (`prisma migrate deploy`) |
| `npm run db:seed` | Create the Hub Owner and a starter trip |

Helper scripts in `scripts/`:

- `sample-china-trip.mjs` — generates the "VIVES China Tech Trip 2027" sample trip
  (23 moments, generated illustrations, cover). `DRY=1` writes previews only.
- `demo-trip.mjs`, `demo-cover.mjs` — older demo generators, useful as templates.
- `screenshots.mjs` — Playwright screenshots in light and dark mode.
- `bookstack.py` — syncs `docs/*.md` to a BookStack book inside the "Projecten" shelf.
- `backup.sh` — dumps the production DB and media volume into `~/backups/` with 14-day
  retention (installed as a daily cron job on the host).
- `cleanup-media.sh` — reports (and with `--delete` removes) media files not referenced by
  any database row.
- `deploy.sh prod|dev` — typechecks, tests, packages the source, deploys to the host and
  waits for the health endpoint.
- `*.sh` — API smoke tests (authz, publishing, timeline, workflow, revisions). They read
  `TEST_OWNER_EMAIL` and require `TEST_OWNER_PASSWORD` from the environment.
- `sample-china-trip.mjs`, `demo-trip.mjs`, `demo-cover.mjs`, `screenshots.mjs` require
  `OWNER_PASSWORD` from the environment; no credentials are stored in the repository.

## Documentation

Project documentation is maintained in English in BookStack (book "Travel Hub", shelf
"Projecten") and is intentionally not stored in this repository. This covers the overview,
architecture, installation, networking, administration, user guide, backup and restore,
security, troubleshooting, development, decisions and styling.

## License

MIT — see [LICENSE](LICENSE).
