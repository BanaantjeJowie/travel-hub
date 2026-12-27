# Travel Hub — Development Handoff

**Prepared:** 2026-12-27
**For:** Hermes Agent (and any future AI coding agent)
**Repository:** https://github.com/BanaantjeJowie/travel-hub (branch `main`)
**Live deployment:** `http://192.168.0.115:3100` (LAN) · `https://travelhub.banaantjejowie.com` (public)

This document is the entry point for continuing development. It captures the project's
purpose, the full history of decisions made with the previous agent, the exact current
state, and what to do next. Read it before touching code.

Companion documents:

| File | What it covers |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Rules, conventions and guardrails for AI agents working on this repo |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Technical architecture, structure, components, data flows |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Decisions and the reasoning behind them, including rejected options |
| [`docs/TODO.md`](docs/TODO.md) | Remaining work, known bugs, technical debt, priorities |
| [`docs/00-ontwerp.md`](docs/00-ontwerp.md) … [`docs/12-styling-thema.md`](docs/12-styling-thema.md) | Original Dutch documentation (13 chapters, synced to BookStack) |
| [`README.md`](README.md) | Public-facing project readme |

> **Language note:** the existing `docs/00`–`docs/12` chapters are written in Dutch and are
> the user-facing documentation (also published to BookStack). The handoff documents
> (`HANDOFF.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/TODO.md`)
> are in English because they are written for the next agent. Do not translate the Dutch
> chapters unless asked.

---

## 1. What this project is

Travel Hub is a **self-hosted, personal version of Polarsteps**: a hub with multiple trips,
where each trip is a single page containing an introduction, practical info, a route map and
one continuous timeline of moments (events/activities) with photos and videos.

The owner (the user, GitHub `BanaantjeJowie`) is the hub owner. Per trip he can add people
who may edit that trip. Publishers edit the trip directly on the trip page — there are no
separate tabs for photos, journal or locations.

The first real trip is the **VIVES China Tech Trip 2027** (25 March – 3 April 2027:
Brussels → Beijing → Shenyang → Shanghai → Suzhou → Hangzhou), built from a PDF itinerary.

### Original requirements (from the initial Dutch design brief)

- One central hub with multiple trips; one global account per user.
- Person profiles exist independently of accounts (a traveler does not need an account).
- Roles and rights are assigned per trip; the hub owner adds editors per trip.
- Each trip has its own privacy and publication settings.
- Public visitors can view published content without an account.
- Contributions are submitted for approval by default (`DRAFT → PENDING → PUBLISHED | REJECTED`).
- Mobile-friendly, usable while travelling.
- Self-hosted via Docker on the user's own Docker server (not local Docker).
- External access via the existing Cloudflare infrastructure.
- Technical and user documentation kept in BookStack (KnowledgeHub).

### Requirements added later (in the user's own words, paraphrased)

- Polarsteps model: one timeline per trip, editable on one page by publishers, per-trip
  intro/info, fullscreen photos.
- Cover image per trip; dark mode; a full styling overhaul; a new teal/amber palette.
- Favicon; full user and people editing; profile photos for users.
- Read EXIF metadata from uploads to pre-fill date/time and location.
- Automatic coordinates for manually entered locations; a map of all events with a ghost trail.
- Footer credits and links the owner's GitHub account.
- Trip author can be changed.
- Video playback must work.
- Sample trip from the China itinerary PDF with locations, times, photos, descriptions.
- Clickable map pins that jump to the matching timeline card, and the reverse (click the
  location text to go to the map).
- Direction on the ghost trail (not just lines).
- Back-to-top button; event categories with colours (start, transport, hotel, food,
  sightseeing, end, …); scroll progress bar.
- Travelers list per trip with quick-add for people without an account; travelers can be
  attached to individual moments (only people already on the trip's traveler list).
- Better interface and more freedom when editing trip properties (title, etc.), including
  editing the travelers list from trip properties.
- Map location names in English.
- Global language setting (English and Dutch), **plus** a visitor-facing language switch in
  the header; the admin panel only sets the *default* language.
- Owners can configure the homepage and the featured trip.
- **Only forever-free APIs** — no paid or metered services.
- Travelers added to a trip must appear on the People tab (not only admin-created people).
- Map must not paint over the sticky navbar while scrolling.
- BookStack documentation moved into a "Projecten" shelf.
- Help button with a quick guide.
- Mobile responsiveness review.
- Make it a proper GitHub repo and commit; remove Copilot from contributors.

---

## 2. Current development state (verified 2026-12-27)

### Repository

- Branch `main`, tracking `origin/main`.
- Three pushed commits: `5a5b414` (initial commit), `521df47` (CI workflow) and `3b5a0a1`
  (handoff docs). The working tree additionally contains the **uncommitted 2026-12-27
  maintenance round** described in §8.
- No other branches.
- CI (`.github/workflows/ci.yml`) runs `npm ci`, `prisma generate`, `typecheck`, `test`,
  `build` on Node 22 with dummy env vars. The build retries once on the Google Fonts flake.
- Unit tests live in `tests/` and run with `npm test` (Node test runner via `tsx`).

### Live deployment

- Docker host: `bananafin@192.168.0.115`, production directory `~/travel-hub`, development
  directory `~/travel-hub-dev` (SSH works via the `bananafin-kh` alias).
- Production containers `travel-hub-app-1` and `travel-hub-db-1` are healthy; dev containers
  `travelhub-dev-app-1` and `travelhub-dev-db-1` are healthy too.
- `/api/health` returns `200 {"ok":true}` on the LAN address, the public hostname and dev
  (`:3200`).
- PostgreSQL is only on the internal Docker network; only port 3100 (prod) and 3200 (dev)
  are published.
- Media lives on the `travelhub_media` Docker volume (`/app/storage`); dev uses
  `travelhub-dev_travelhub_dev_media`.
- `NEXTAUTH_URL` on the host is `https://travelhub.banaantjejowie.com`; the baseline
  migration is marked applied on the host database (`prisma migrate status` is clean).
- Dev stack: `docker-compose.dev.yml` in `~/travel-hub-dev`; copy production data with
  `bash scripts/dev-copy-prod.sh`. Dev is LAN-only and never routed through Cloudflare.

### Database state

| Entity | Count / detail |
|---|---|
| Trips | 6 |
| Users | 6 |
| People | 5 |
| Timeline events | 43 |
| Media | 149 |

Trips:

| Slug | Public | Archived | Events | Notes |
|---|---|---|---|---|
| `vives-china-2027-itinerary` | yes | no | 23 | The sample China trip; 47 media, 4 travelers, cover, `requireApproval = false` |
| `china-2027` | no | yes | 4 | Earlier test trip, superseded |
| `demo-alpen` | no | yes | 6 | Old demo trip |
| `ilovesabrina` | no | no | 1 | Private, 2 travelers |
| `manchester-bmth` | no | no | 8 | Private, 2 travelers |
| `sidney-sweeny` | no | no | 1 | Private |

Users: one `HUB_OWNER` test account (`test@ai.com`, name "Ai agent"), the original
`owner@travelhub.local` (active again after being temporarily re-enabled), two `HUB_ADMIN`
accounts, one other `HUB_OWNER`, and one inactive `USER`. **Credentials are not recorded in
this repository** — ask the owner or read the host `.env` / database.

Site settings (`Setting` key `site`): `locale: "nl"`, `featuredTripId` = the China trip id,
`homepageHeadline: null`, `homepageSubheadline: null`.

### What works today

- Public site: home (featured trip + grid), `/travels`, `/travels/[slug]`, `/people`,
  `/people/[slug]`, `/login`, `/invite`, `/account`.
- Admin: dashboard, trips, trip settings, review queue, people, locations, users, invites,
  audit log, site settings — all translated NL/EN.
- One-page timeline editor for publishers: add/edit/delete moments, upload photos and videos,
  edit trip intro/info/summary, upload/remove cover, submit for approval, attach travelers.
- Route map (Leaflet + Esri tiles) with category-coloured pins, dashed ghost trail with
  direction arrows, fit-to-bounds, pin → card and location text → map navigation.
- Categories (8) with colour and icon on timeline dot, badge and map pin.
- Scroll progress bar and back-to-top button.
- Travelers per trip (quick-add creates a `Person` on the fly) and per moment.
- EXIF date/GPS auto-fill on upload; Nominatim forward/reverse geocoding.
- Visitor-facing NL/EN switch in the header (`localStorage` key `th-locale`); admin sets the
  default language.
- Light/dark theme (`localStorage` key `th-theme`), responsive down to ~390px.
- Help dialog (quick guide) in the header.
- Video playback with HTTP Range support.
- BookStack sync: book "Travel Hub" (id 49) inside shelf "Projecten" (id 74), 13 Dutch
  chapters plus the English handoff docs.

### What is not done

See [`docs/TODO.md`](docs/TODO.md). Highlights: the migration baseline still has to be
marked applied on the host database, legacy models/APIs are still present (owner decision),
API error messages are still Dutch, the test suite covers pure modules only, and the shell
smoke scripts still reference old demo data (some assertions return 404 on the current
production dataset).

---

## 3. Conversation context and history

This section records *why* the project looks the way it does. It was reconstructed from the
previous agent's session logs and checkpoints.

### Phase 0 — Original brief

The user pasted a detailed Dutch design document (`travel-hub-definitief-ontwerp.md`, now
preserved as `docs/00-ontwerp.md`). It specified a multi-trip hub with accounts, people,
roles, approval workflow, media pipeline, map, journal, BookStack docs and Docker hosting.

The user immediately added: **"do not use local docker but my docker server"**. All
deployment has gone through SSH to `192.168.0.115` ever since.

### Phase 1 — Initial build

The full app was built from the brief: Prisma schema, Auth.js v5 credentials, RBAC, media
pipeline (Sharp + exifr), API routes, public pages, admin pages, Dockerfile, Compose file.
It was deployed to `~/travel-hub` on the host and verified with shell smoke tests.

### Phase 2 — The Polarsteps pivot

The user rejected the multi-tab structure: *"dit is niet echt wat ik wou … ik wil alles in 1
tijdlijn en bewerkbaar op 1 pagina als je publisher bent … ik wil gewoon eigenlijk een beetje
mijn eigen versie van polarsteps.com"*.

This produced the core model of the app today:

- `TimelineEvent` (title, body, category, location, coordinates, `occurredAt`, status,
  `sortOrder`, author) with `Media.eventId`.
- `Trip.intro` and `Trip.info`.
- A single `/travels/[slug]` page rendering `TripTimeline`, editable in place by publishers.
- The separate timeline/gallery/map/journal subpages were deleted.
- A fullscreen `Lightbox`.

The old `TripDay` / `Activity` / `Location` / `TripLocation` / `JournalEntry` models were
kept in the schema for compatibility but are no longer used by the main UI.

### Phase 3 — Demo trip, cover, styling, dark mode, palette

- A demo trip (`demo-alpen`) with generated SVG→JPEG images.
- Cover images (`Trip.coverKey`, 2400×1350 WebP, own route).
- Dark mode via `.dark` class + CSS variables; a full styling overhaul (Fraunces / Nunito
  Sans / JetBrains Mono, rounded cards, pill buttons).
- An Impeccable polish pass (removed eyebrow labels, replaced the emoji logo with `LogoMark`,
  removed double elevation).
- The user disliked the first warm palette, so it was replaced with the current cool
  slate + teal + amber palette (light and dark variants).

### Phase 4 — Accounts, media metadata, map, author, video

- Favicon (`icon.svg`, `icon.png`, `apple-icon.png`).
- Full user editing (name, email, role, active, password, linked person) and people editing.
- Profile photos (`User.avatarKey`, `/api/me/avatar`, `/account`).
- EXIF auto-fill of moment date and location; Nominatim geocoding with throttling and cache.
- Route map with a dashed ghost trail.
- `Trip.authorId` so the trip author can be changed.
- Footer credit linking `https://github.com/BanaantjeJowie`.
- Video playback fixed by adding HTTP Range support to `/api/media/[id]/file`.

### Phase 5 — Sample China trip and two real bug fixes

- `scripts/sample-china-trip.mjs` generated the trip `vives-china-2027-itinerary` from the
  PDF itinerary: 23 moments, 47 generated illustrations, cover, intro, info, coordinates.
- **Leaflet fit-bounds bug:** `MapContainer`'s `center`/`zoom` only apply on mount, so the
  map showed only Europe. Fixed with a `FitBounds` child using `useMap()` + `fitBounds`, and
  by memoizing `mapPoints`.
- **Zod 4 `.partial()` bug:** `.partial()` still applies `.default()`, so every trip PATCH
  was silently resetting `countries`, `cities`, `timezone` and `requireApproval`. Fixed with
  dedicated `tripPatchSchema` and `personPatchSchema` (all optional, no defaults).

### Phase 6 — Map/timeline features, travelers, i18n, admin settings, help, mobile, GitHub

- Map pins jump to the matching timeline card; clicking a moment's location text scrolls back
  to the map.
- Direction arrows on the ghost trail (`TrailArrows`).
- Back-to-top button and scroll progress bar.
- 8 categories with colours and icons (`src/lib/categories.ts`).
- Travelers: `TripTraveler` and `EventTraveler` tables. Quick-add creates a `Person` on the
  fly. Event travelers are restricted to the trip's traveler list. `/people` lists travelers.
- Visitor-facing language switch in the header; admin `/admin/site` sets the default
  language, homepage headline/subheadline and featured trip.
- Map z-index fix so Leaflet panes no longer paint over the sticky header.
- Mobile responsiveness pass.
- Help button with a quick guide (rendered through a portal because the header's
  `backdrop-blur` traps `position: fixed`).
- Free-API audit: Esri World Street Map tiles and OpenStreetMap Nominatim only.
- BookStack: docs synced into book "Travel Hub" inside shelf "Projecten".
- Repository made public-ready: README, LICENSE, `.gitignore`, `.gitattributes`, CI workflow.
- Copilot was removed from contributors by rewriting the commit messages.

### Phase 7 — This handoff

The user is migrating development to Hermes Agent on a separate Linux server. No features
were added in this phase; only documentation.

---

## 4. Decisions that matter

Full reasoning is in [`docs/DECISIONS.md`](docs/DECISIONS.md). The short version:

- **One timeline per trip**, not tabs. This is the product's defining decision.
- **Travelers are not users.** `TripTraveler` is independent of access rights; `TripMember`
  carries roles. A traveler can exist without an account.
- **Approval is per trip** (`Trip.requireApproval`). When false, new moments publish
  immediately.
- **Media on a volume, metadata in PostgreSQL.** Originals are kept; Sharp generates `thumbs/`
  (480px) and `web/` (1920px) WebP variants.
- **Free and keyless external services only.** Esri tiles, Nominatim (throttled 1.1 s, 24 h
  in-memory cache, custom User-Agent).
- **Theme and locale are client-side preferences** (`th-theme`, `th-locale` in
  `localStorage`); the admin setting is only the default.
- **Zod patch schemas must not use `.partial()`** on schemas with defaults.
- **Leaflet needs explicit z-index containment** and a `FitBounds` child component.
- **`body { overflow-x: clip }`**, not `hidden`, so the sticky header keeps working.

---

## 5. Explicit instructions for Hermes

### 5.1 Environment

You need:

- Git access to `https://github.com/BanaantjeJowie/travel-hub` (the owner will grant it).
- Node.js 22 (matches Docker and CI) and npm.
- SSH access to the Docker host `bananafin@192.168.0.115` for deployment and database work.
- Docker is **not** used locally. Never run `docker compose` on the dev machine.
- Optional: access to BookStack on the Docker host at `http://localhost:6875` (API token is
  in the host `.env` as `BOOKSTACK_TOKEN`).

### 5.2 Local setup

```bash
npm install
cp .env.example .env      # fill in POSTGRES_PASSWORD, AUTH_SECRET, DATABASE_URL
npx prisma generate
npm run typecheck
npm run build
```

There is no local database requirement for typecheck/build. For a local database, point
`DATABASE_URL` at a PostgreSQL instance and run `npx prisma db push`.

### 5.3 Deployment workflow (the only supported path)

1. Make changes locally.
2. If `prisma/schema.prisma` changed: `npx prisma generate`.
3. `npm run typecheck`, `npm test` and `npm run build`.
4. Package the source (exclude build output, dependencies, media, git, scratch):
   ```bash
   tar --exclude=node_modules --exclude=.next --exclude=storage --exclude=.git \
       --exclude=tsconfig.tsbuildinfo --exclude=screenshots --exclude=.agents \
       --exclude=scripts/_preview -czf ../travel-hub-src.tar.gz .
   ```
5. `scp ../travel-hub-src.tar.gz bananafin@192.168.0.115:~/travel-hub/`
6. On the host:
   ```bash
   cd ~/travel-hub && tar -xzf travel-hub-src.tar.gz \
     && docker compose build app && docker compose up -d app
   ```
7. Verify: `curl http://192.168.0.115:3100/api/health` and check the affected page.

**Known flake:** the Docker build occasionally fails fetching Google Fonts for `next/font`
(`TypeError: Cannot read properties of null (reading '1')` in
`@next/font/dist/google/loader.js`). The Dockerfile and CI now retry the build once
automatically; if it still fails, retry manually. It is not a code problem.

### 5.4 Database changes

The initial migration baseline is in `prisma/migrations/00000000000000_init/migration.sql`.
New schema changes should become Prisma migrations (`npx prisma migrate dev --name <name>`
locally, or `prisma migrate diff` when no database is available). The **existing host
database** still has to be marked as being on the baseline once, with the owner's approval:

```bash
cd ~/travel-hub && docker compose exec -T app npx prisma migrate resolve --applied 00000000000000_init
```

Until that is done (or for a hotfix), apply hand-written SQL on the host:

1. Write a `.sql` file locally.
2. `scp` it to `~/travel-hub/` on the host.
3. On the host:
   ```bash
   cd ~/travel-hub && docker compose exec -T db psql -U travelhub -d travelhub < migration.sql
   ```
4. Update `prisma/schema.prisma` to match and run `npx prisma generate`.

Do not inline SQL with double quotes over SSH — PowerShell quoting will mangle it. Always
use a file.

### 5.5 Guardrails

- **Do not push to GitHub without the owner's approval.**
- **Do not commit secrets, credentials, tokens or `.env` files.** The host `.env` is the
  source of truth for production configuration.
- **Do not change application behaviour as part of documentation or cleanup work.**
- **Do not remove legacy models or APIs** without asking; they are still referenced by some
  admin pages and scripts.
- **Do not add paid, metered or key-requiring external services.** The owner explicitly
  requires forever-free APIs.
- **Do not add a Copilot co-author trailer** to commits. The owner removed Copilot from the
  contributor list on purpose.
- **Do not translate the Dutch `docs/00`–`docs/12` chapters** unless asked.
- Keep the existing design system: CSS variables in `globals.css`, Tailwind tokens, the
  component classes (`.card`, `.panel`, `.btn-*`, `.field`, `.chip`, `.status`, `.link`).
- Follow [`AGENTS.md`](AGENTS.md) for coding standards.

### 5.6 Recommended first task

The maintenance round (§8) already removed the hard-coded passwords, dead code and the
missing migration baseline, and added a first unit-test suite. What remains, in order:

1. Decide with the owner whether the legacy models (`TripDay`, `Activity`, `Location`,
   `TripLocation`, `JournalEntry`, `Revision`) and their APIs should be removed or kept.
2. Then the user-facing work in [`docs/TODO.md`](docs/TODO.md): broader tests,
   backup/restore verification, trip settings UI.
3. Use `~/travel-hub-dev` (port 3200) for testing; reset it to production data with
   `scripts/dev-copy-prod.sh`.

---

## 6. Configuration Hermes will need

| Item | Where | Notes |
|---|---|---|
| GitHub repo access | `BanaantjeJowie/travel-hub` | Owner must grant push access |
| SSH to Docker host | `bananafin@192.168.0.115` | Passwordless from the old dev machine; Hermes needs its own key |
| Host project dir | `~/travel-hub` | Contains `.env`, `docker-compose.yml`, source |
| Host `.env` | `~/travel-hub/.env` | `POSTGRES_*`, `AUTH_SECRET`, `NEXTAUTH_URL`, `APP_PORT`, `BOOKSTACK_URL`, `BOOKSTACK_TOKEN` |
| BookStack | `http://localhost:6875` on the host | Book "Travel Hub" (49), shelf "Projecten" (74); sync script publishes the 13 Dutch chapters + English handoff docs |
| Public hostname | `https://travelhub.banaantjejowie.com` | Returns 200; `NEXTAUTH_URL` on the host points at this hostname |
| Dev stack | `~/travel-hub-dev` on the host | `docker-compose.dev.yml`, port 3200, LAN-only; DB/media copied from prod via `scripts/dev-copy-prod.sh` |
| Node version | 22 | Matches Dockerfile and CI |
| Test accounts | In the live database | Ask the owner for credentials; do not store them in the repo |

---

## 7. Context that could not be recovered

- The original pasted design brief (`Pasted text #1`) was not stored verbatim in the session
  log; its content survives as `docs/00-ontwerp.md`.
- The PDF itinerary (`VIVES China Tech Trip 2027 – Itinerary.pdf`) is not in the repository.
  Its content was extracted into `scripts/sample-china-trip.mjs` (the 23 events and their
  descriptions), which is the practical source of truth for the sample trip.
- Some intermediate reasoning from the earlier sessions exists only as checkpoint summaries;
  the decisions themselves are recorded in `docs/DECISIONS.md` and `docs/11-beslissingen.md`.
- The public hostname is served by a Cloudflare Tunnel managed by the owner (documented in
  `docs/04-netwerk-cloudflare.md`); `NEXTAUTH_URL` now points at it.

---

## 8. Maintenance round — 2026-12-27 (uncommitted in the working tree)

After the handoff, a clean-up round was done on Hermes:

- **Secrets:** removed the hard-coded default seed password and the
  committed bcrypt hash from `.env.example`, `prisma/seed.ts`, `scripts/seed-owner.mjs`,
  `scripts/seed-owner.sql`, the demo/sample/screenshot scripts and the shell smoke tests.
  They now require `SEED_OWNER_PASSWORD`, `TEST_OWNER_PASSWORD` or `OWNER_PASSWORD`;
  `seed-owner.sql` hashes the psql variable `:pw` with `pgcrypto`.
- **Dead code:** deleted `src/components/media-grid.tsx`,
  `src/components/resumable-uploader.tsx`, `src/lib/rate-limit.ts`,
  `/api/upload/chunk` and `/api/upload/complete` (no importers).
- **Migrations:** added the baseline migration `prisma/migrations/00000000000000_init` +
  `migration_lock.toml`, generated with `prisma migrate diff --from-empty`.
- **Tests:** added `tests/` (validation patch schemas, i18n/categories, geocoding) and the
  `npm test` script; CI runs `npm test`.
- **CI/Docker:** build step retries once on the Google Fonts fetch flake.
- **Admin i18n:** translated the admin pages and components (dashboard, trips, review
  queue, trip settings, users, people, invites, locations, invite form, avatar uploader)
  using `useLocale()`/`translate()` and new `adm.*` keys in `src/lib/i18n.ts`.
- **Docs:** corrected `docs/04-netwerk-cloudflare.md` (tunnel/hostname and `NEXTAUTH_URL`),
  installation/development/README/Ops docs ([`docs/TODO.md`](docs/TODO.md),
  [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), `AGENTS.md`, this file), and extended
  `scripts/bookstack.py` to publish the English handoff docs alongside the Dutch chapters.
  BookStack was re-synced.

Verified locally: `npm ci`, `prisma generate`, `prisma validate`, `npm run typecheck`,
`npm test` (13 tests), `npm run build` all succeed.

**Deployment (same round):** the tarball was deployed to `~/travel-hub`; the app container
was rebuilt and is healthy; `/api/health` returns 200 on LAN, public hostname and dev.
`NEXTAUTH_URL` was set to `https://travelhub.banaantjejowie.com` (backup of `.env` kept on
the host), the baseline migration was marked applied, and a dev stack was created in
`~/travel-hub-dev` (port 3200) as a copy of production (DB + 472 media files) with
`scripts/dev-copy-prod.sh`. Smoke scripts were run against dev; after the tests dev was
reset to a clean copy of production.

**Follow-up feature rounds (same day, deployed to production):** permanent trip deletion
for the Hub Owner, account self-service (name/email/password, avatar upload) on `/account`,
account profile pictures for people linked to a user, and a stability/UX round (rate
limiting, content-based upload validation, session invalidation, backup automation +
restore test, ESLint, timeline search/filters, trip stats, print/PDF, GPX export, person
moments, audit search, deploy script). Each round was tested on the dev stack (port 3200)
before being deployed to `~/travel-hub`; migration `20261227120000_account_session_version`
was applied to dev and prod.
