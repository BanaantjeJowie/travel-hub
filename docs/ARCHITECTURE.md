# Architecture

Technical architecture of Travel Hub. This document complements the Dutch chapter
[`02-architectuur.md`](02-architectuur.md) with the current implementation details.

---

## 1. System overview

```mermaid
flowchart LR
    V[Visitor / Publisher] -->|HTTPS| CF[Cloudflare Tunnel / LAN]
    CF --> APP[Next.js 15 app<br/>Docker container :3000]
    APP -->|Prisma 7 + pg adapter| DB[(PostgreSQL 16<br/>internal network)]
    APP -->|Sharp / exifr| VOL[(travelhub_media volume<br/>/app/storage)]
    APP -->|HTTPS| ESRI[Esri World Street Map tiles]
    APP -->|HTTPS| NOM[OpenStreetMap Nominatim]
    APP -->|HTTP| BS[BookStack<br/>docs sync only]
```

| Component | Technology | Notes |
|---|---|---|
| Web application | Next.js 15 App Router, React 19, TypeScript | Public site, `/admin`, API routes |
| Database | PostgreSQL 16 | Internal Docker network only, not published |
| ORM | Prisma 7 with `@prisma/adapter-pg` | Datasource URL in `prisma.config.ts` |
| Auth | Auth.js v5 (NextAuth), credentials provider, JWT sessions | 14-day max age, `trustHost: true` |
| Media processing | Sharp, exifr | WebP variants, EXIF date/GPS |
| Map | Leaflet 1.9 + react-leaflet 5 | Client-side, Esri tiles |
| Geocoding | OpenStreetMap Nominatim | Throttled 1.1 s, 24 h in-memory cache |
| Styling | Tailwind CSS 3 + CSS variables | Light/dark via `.dark` class |
| Deployment | Docker Compose | App on host port 3100, media on a volume |

All external services are free and keyless.

---

## 2. Repository structure

```
.
├── .github/workflows/ci.yml     CI: npm ci, prisma generate, typecheck, test, build (Node 22)
├── Dockerfile                   Multi-stage build, standalone output, non-root user
├── docker-compose.yml           Production stack (db + app services, volumes, healthchecks)
├── docker-compose.dev.yml       Development stack on port 3200 with separate volumes
├── prisma/
│   ├── schema.prisma            Data model
│   ├── seed.ts                  Creates the Hub Owner and a starter trip
│   └── migrations/              Prisma migration history (baseline 00000000000000_init)
├── scripts/                     Helper scripts (see §8)
├── tests/                       Unit tests (node:test via tsx, run with `npm test`)
├── docs/                        Dutch chapters 00–12 + English handoff docs
├── public/                      Static assets (currently only .gitkeep)
├── src/
│   ├── app/
│   │   ├── (public)/            Public route group
│   │   ├── admin/               Admin route group
│   │   ├── api/                 Route handlers
│   │   ├── login/, invite/      Auth pages
│   │   ├── layout.tsx           Root layout, fonts, theme script
│   │   ├── globals.css          CSS variables, component classes, Leaflet fixes
│   │   └── icon.svg, icon.png, apple-icon.png
│   ├── components/              Client UI components
│   ├── lib/                     Server/shared libraries
│   └── types/                   TypeScript augmentations
├── HANDOFF.md                   Development handoff
├── AGENTS.md                    Agent instructions
└── README.md
```

---

## 3. Data model

Defined in [`prisma/schema.prisma`](../prisma/schema.prisma).

### Accounts and people

- **`User`** — global account: `email`, `name`, `passwordHash`, `globalRole`
  (`HUB_OWNER | HUB_ADMIN | USER`), `isActive`, `avatarKey`. One optional `Person`.
- **`Person`** — public profile independent of accounts: `slug`, `displayName`, `bio`,
  `avatarKey`, `isPublic`, optional `userId`. A person can exist without ever logging in.
- **`TripMember`** — links a `User` or `Person` to a `Trip` with a `TripRole`
  (`TRIP_OWNER | TRIP_ADMIN | PUBLISHER | PARTICIPANT`). Carries access rights.
- **`TripTraveler`** — links a `Person` to a `Trip` as someone who travelled along.
  Independent of access rights; no account required.
- **`Invitation`** — invite-only registration, optionally bound to a trip and role.

### Trips and content

- **`Trip`** — `slug`, `title`, `summary`, `description`, `intro`, `info`, `coverKey`,
  `authorId` (→ `User`), `startDate`, `endDate`, `timezone`, `countries[]`, `cities[]`,
  `isPublic`, `isArchived`, `requireApproval`.
- **`TimelineEvent`** — a moment on the trip timeline: `title`, `body`, `category`,
  `locationName`, `latitude`, `longitude`, `occurredAt`, `status`
  (`DRAFT | PENDING | PUBLISHED | REJECTED`), `publishedAt`, `reviewNote`, `sortOrder`,
  `authorId`, optional `dayId` and `tripLocationId`. Has `media[]` and `travelers[]`.
- **`EventTraveler`** — links a `Person` (from the trip's traveler list) to a moment.
- **`Media`** — photo or video: `kind` (`PHOTO | VIDEO`), `originalName`, `storageKey`,
  `thumbKey`, `webKey`, `mimeType`, `sizeBytes`, `width`, `height`, `durationSec`, `title`,
  `description`, `credit`, `takenAt`, `latitude`, `longitude`, `status`, `publishedAt`,
  `reviewNote`, `uploaderId`, `personId`, `eventId`, optional `dayId`/`tripLocationId`.

### Legacy models (still in schema, not used by the main UI)

- **`TripDay`**, **`Activity`** — the original day/activity itinerary.
- **`Location`**, **`TripLocation`** — reusable locations and trip-bound links.
- **`JournalEntry`** — the original journal entries.
- **`Revision`** — proposed changes to published media/journal content.

### Account requests and notifications

- `AccountRequest` stores public account applications (`/request-account`, `/admin/requests`).
- `notifications` Setting holds the Discord webhook URL; only the Hub Owner can read status or
  change it via `/api/admin/notifications`.

### System

- **`AuditLog`** — `action`, `entity`, `entityId`, `detail` (JSON), `userId`, `ip`.
- **`Setting`** — key/value JSON. The `site` key holds `locale`, `homepageHeadline`,
  `homepageSubheadline`, `featuredTripId`.

### Relationships (simplified)

```mermaid
erDiagram
    User ||--o| Person : "optional link"
    User ||--o{ TripMember : "has"
    Person ||--o{ TripMember : "has"
    Trip ||--o{ TripMember : "has"
    Trip ||--o{ TripTraveler : "has"
    Person ||--o{ TripTraveler : "is"
    Trip ||--o{ TimelineEvent : "has"
    TimelineEvent ||--o{ Media : "has"
    TimelineEvent ||--o{ EventTraveler : "has"
    Person ||--o{ EventTraveler : "is"
    User ||--o{ Trip : "author"
    Trip ||--o{ Media : "has"
```

---

## 4. Authorization

All checks live in [`src/lib/rbac.ts`](../src/lib/rbac.ts).

| Function | Rule |
|---|---|
| `getSessionUser()` | Reads the JWT session, loads the user, returns `null` if missing or `isActive = false` |
| `isHubAdmin(user)` | `HUB_OWNER` or `HUB_ADMIN` |
| `isHubOwner(user)` | `HUB_OWNER` only |
| `getTripRole(userId, tripId)` | Role from `TripMember` |
| `canManageTrip(user, tripId)` | Hub admin, or `TRIP_OWNER` / `TRIP_ADMIN` |
| `canPublishToTrip(user, tripId)` | Hub admin, or `TRIP_OWNER` / `TRIP_ADMIN` / `PUBLISHER` |
| `canViewTrip(user, tripId)` | Public and not archived, or hub admin, or any trip member |
| `requireUser`, `requireHubAdmin`, `requireTripManager`, `requireTripPublisher` | Throw `UnauthorizedError` / `ForbiddenError` |

Every API route calls these before touching the database. `handleError` in
[`src/lib/http.ts`](../src/lib/http.ts) maps the errors to 401/403.

---

## 5. Request and data flows

### 5.1 Viewing a trip

1. `GET /travels/[slug]` → server component
   [`src/app/(public)/travels/[slug]/page.tsx`](<../src/app/(public)/travels/[slug]/page.tsx>).
2. Loads the trip, checks `canViewTrip`, computes `canEdit = canPublishToTrip`.
3. Loads events (all statuses for editors, `PUBLISHED` only for visitors), their media,
   author and travelers; loads the trip's travelers and all public people.
4. Passes everything to `TripTimeline` (client component), which renders the hero, intro,
   info, route map, timeline, travelers panel, progress bar and back-to-top button.

### 5.2 Creating or editing a moment

1. Publisher submits the "new moment" form in `TripTimeline`.
2. `POST /api/trips/[id]/events` validates the title, geocodes `locationName` if coordinates
   are missing (or reverse-geocodes if only coordinates are given), and creates the event.
   Status is `PUBLISHED` when `Trip.requireApproval` is false, otherwise `DRAFT`.
3. Files are uploaded to `POST /api/events/[id]/media` (multipart). Each file is processed by
   `processUpload` (Sharp variants + EXIF), stored as `Media`, and the first photo's EXIF
   date/GPS fills missing event fields.
4. Editing uses `PATCH /api/events/[id]`; deleting uses `DELETE /api/events/[id]` (requires
   `canManageTrip`).
5. Submitting for approval uses `POST /api/events/[id]/submit`; reviewing uses
   `POST /api/events/[id]/review` (approving also publishes the event's media).

### 5.3 Media pipeline

```mermaid
flowchart TD
    A[Upload multipart] --> B{MIME allowed?}
    B -- no --> X[400 error]
    B -- yes --> C[Write original to photos/ or videos/]
    C --> D{Photo?}
    D -- no --> E[Return video metadata]
    D -- yes --> F[Sharp: metadata width/height]
    F --> G[exifr: DateTimeOriginal, GPS]
    G --> H[Sharp: thumb 480px WebP]
    H --> I[Sharp: web 1920px WebP]
    I --> J[Create Media row]
```

- Storage keys are generated by `newKey(prefix, ext)` as
  `<prefix>/<YYYY-MM>/<random>.<ext>`.
- `resolveKey` in `src/lib/storage.ts` normalizes and rejects path traversal.
- Serving: `GET /api/media/[id]/file?v=thumb|web|original`. Unpublished media requires
  `canViewTrip`. Supports `Range` requests (206, `Content-Range`, `Accept-Ranges`) for video.
- Covers: `POST /api/trips/[id]/cover` → 2400×1350 WebP; `GET /api/trips/[id]/cover/file`.
- Avatars: `POST /api/me/avatar` → 512×512 WebP; `GET /api/users/[id]/avatar/file` and
  `GET /api/people/[id]/avatar/file`.

### 5.4 Geocoding

`src/lib/geocode.ts`:

- `forwardGeocode(query)` → `GET https://nominatim.openstreetmap.org/search?...&accept-language=en`
- `reverseGeocode(lat, lon)` → `GET https://nominatim.openstreetmap.org/reverse?...&accept-language=en`
- Requests are serialized with a 1.1 s minimum gap, cached in memory for 24 h, sent with a
  custom `User-Agent`, and time out after 8 s.
- Results are English (`accept-language=en`), matching the requirement that map locations are
  in English.

### 5.5 Map and timeline interaction

- `TripTimeline` builds `mapPoints` (memoized) from events that have coordinates.
- `TripMap` renders Leaflet with Esri tiles, a dashed `Polyline` ghost trail, `TrailArrows`
  (arrowheads at segment midpoints, redrawn on zoom), and category-coloured `divIcon` pins.
- `FitBounds` fits all points on mount/change; when `activeId` changes it flies to that point.
- Clicking a pin calls `onSelect(id)` → `scrollToEvent(id)` scrolls the matching card into
  view and highlights it.
- Clicking the location text on a card calls `scrollToMap()` and sets the active pin.

### 5.6 Internationalization

- `src/lib/i18n.ts` defines `nl` and `en` dictionaries and `translate(locale, key, vars)`.
- `LocaleProvider` (client context) reads the default from the server and overrides it with
  `localStorage["th-locale"]`. `LocaleToggle` in the header switches it.
- Server components call `getLocale()` (from `src/lib/settings.ts`) and `translate()`.
- `document.documentElement.lang` is updated when the locale changes.
- The admin setting `/admin/site` stores the default locale in `Setting` key `site`.

### 5.7 Theme

- `ThemeToggle` toggles `.dark` on `<html>` and stores `th-theme` in `localStorage`.
- An inline script in `src/app/layout.tsx` applies the stored or system preference before
  first paint.
- All colours are CSS variables in `src/app/globals.css` with light and `.dark` values.

### 5.8 Site settings

- `getSiteSettings()` / `saveSiteSettings()` in `src/lib/settings.ts` read/write the `site`
  row in `Setting`.
- `GET/PATCH /api/settings` — PATCH requires `isHubOwner`.
- `/admin/site` renders `SiteSettings` with the default language, homepage headline and
  subheadline, and the featured trip.

---

## 6. API surface

### Auth and account

| Route | Methods | Notes |
|---|---|---|
| `/api/auth/[...nextauth]` | GET, POST | Auth.js handlers |
| `/api/register` | POST | Invite-only registration |
| `/api/me/avatar` | POST, DELETE | Current user's avatar |
| `/api/users/[id]/avatar/file` | GET | User avatar |
| `/api/people/[id]/avatar/file` | GET | Person avatar |

### Trips

| Route | Methods | Notes |
|---|---|---|
| `/api/trips` | GET, POST | POST requires hub admin |
| `/api/trips/[id]` | GET, PATCH, DELETE | PATCH uses `tripPatchSchema`; DELETE archives |
| `/api/trips/[id]/events` | GET, POST | Timeline moments |
| `/api/trips/[id]/travelers` | GET, POST, DELETE | Quick-add creates a `Person` |
| `/api/trips/[id]/members` | POST, PATCH, DELETE | Access roles |
| `/api/trips/[id]/cover` | POST, DELETE | Cover upload/remove |
| `/api/trips/[id]/cover/file` | GET | Cover image |
| `/api/trips/[id]/media` | GET, POST | Legacy trip-level media |
| `/api/trips/[id]/days`, `/days/[dayId]/activities` | — | Legacy itinerary |
| `/api/trips/[id]/locations` | — | Legacy locations |
| `/api/trips/[id]/journal` | — | Legacy journal |

### Events and media

| Route | Methods | Notes |
|---|---|---|
| `/api/events/[id]` | GET, PATCH, DELETE | DELETE requires `canManageTrip` |
| `/api/events/[id]/media` | POST | Upload + EXIF auto-fill |
| `/api/events/[id]/submit` | POST | Submit for approval |
| `/api/events/[id]/review` | POST | Approve/reject (requires `canManageTrip`) |
| `/api/events/[id]/travelers` | POST, DELETE | Only trip travelers allowed |
| `/api/media/[id]` | GET, PATCH, DELETE | PATCH on published media creates a revision |
| `/api/media/[id]/file` | GET | Variants + Range support |
| `/api/media/[id]/submit`, `/review` | POST | Legacy review flow |

### People, admin, settings

| Route | Methods | Notes |
|---|---|---|
| `/api/people` | GET, POST | POST requires hub admin |
| `/api/people/[id]` | GET, PATCH, DELETE | PATCH uses `personPatchSchema` |
| `/api/admin/users` | GET, PATCH | Full user editing |
| `/api/admin/audit` | GET | Audit log |
| `/api/invites`, `/api/invites/[id]` | GET, POST, DELETE | Invitations |
| `/api/locations`, `/api/locations/[id]` | — | Legacy locations |
| `/api/journal/[id]`, `/submit`, `/review` | — | Legacy journal |
| `/api/revisions/[id]` | POST | Approve/reject a revision |
| `/api/settings` | GET, PATCH | PATCH requires hub owner |
| `/api/health` | GET | `SELECT 1` health check |

---

## 7. Pages

### Public (`src/app/(public)/`)

| Route | File | Purpose |
|---|---|---|
| `/` | `page.tsx` → `HomeView` | Hero, featured trip, trip grid |
| `/travels` | `travels/page.tsx` → `TravelsView` | Public trips |
| `/travels/[slug]` | `travels/[slug]/page.tsx` → `TripTimeline` | The trip page |
| `/people` | `people/page.tsx` | Public people |
| `/people/[slug]` | `people/[slug]/page.tsx` | Person profile and trip history |
| `/account` | `account/page.tsx` | Profile photo and account info |

`/login` and `/invite` live outside the public group.

### Admin (`src/app/admin/`)

| Route | Purpose |
|---|---|
| `/admin` | Dashboard with counts and recent trips |
| `/admin/trips` | Trip list and create form |
| `/admin/trips/[id]` | `TripSettings`: trip data, cover, author, travelers, members |
| `/admin/review` | Pending events, media, entries, revisions |
| `/admin/people` | People management |
| `/admin/locations` | Legacy locations |
| `/admin/users` | Users (hub admin) |
| `/admin/invites` | Invitations (hub admin) |
| `/admin/audit` | Audit log (hub admin) |
| `/admin/site` | Site settings (hub owner) |

The admin layout requires a session and wraps children in `LocaleProvider`.

---

## 8. Components

| Component | Role |
|---|---|
| `trip-timeline.tsx` | Core trip page: hero, cover, intro/info editing, route map, timeline, moment editor, media upload, lightbox, travelers, progress bar, back-to-top |
| `trip-map.tsx` | Leaflet map, `FitBounds`, `TrailArrows`, category pins |
| `lightbox.tsx` | Fullscreen image/video viewer with keyboard navigation |
| `travelers-panel.tsx` | Trip traveler list with quick-add and existing-person picker |
| `trip-settings.tsx` | Admin trip settings, cover, author, travelers, members |
| `trip-create-form.tsx` | Create a trip |
| `home-view.tsx`, `travels-view.tsx` | Home and travels listings |
| `site-header.tsx`, `site-footer.tsx` | Header (nav, locale, theme, help, avatar) and footer (GitHub credit) |
| `locale-provider.tsx`, `locale-toggle.tsx` | Locale context and switch |
| `theme-toggle.tsx` | Light/dark switch |
| `help-button.tsx` | Quick guide dialog (portal) |
| `avatar.tsx`, `avatar-uploader.tsx` | Avatar display and upload |
| `logo-mark.tsx` | SVG logo |
| `admin-nav.tsx` | Admin navigation |
| `admin-page-header.tsx`, `admin-dashboard.tsx`, `admin-trips-view.tsx`, `audit-log-view.tsx` | Translated admin page headers and views |
| `site-settings.tsx` | Site settings form |
| `review-queue.tsx` | Review queue |
| `people-admin.tsx`, `users-admin.tsx`, `invites-admin.tsx`, `locations-admin.tsx` | Admin CRUD |
| `invite-form.tsx` | Invite registration form |

---

## 9. Libraries (`src/lib/`)

| File | Responsibility |
|---|---|
| `db.ts` | Prisma client singleton with `PrismaPg` adapter |
| `auth.ts` | Auth.js v5 configuration (credentials, JWT, callbacks) |
| `rbac.ts` | Session user, role checks, `require*` helpers, error classes |
| `http.ts` | `jsonError`, `handleError`, `clientIp` |
| `validation.ts` | Zod schemas, including `tripPatchSchema` and `personPatchSchema` |
| `media.ts` | MIME detection, Sharp variants, EXIF extraction, `MAX_UPLOAD_BYTES` |
| `storage.ts` | File read/write/remove under `MEDIA_ROOT`, key generation, path safety |
| `geocode.ts` | Nominatim forward/reverse with throttle and cache |
| `i18n.ts` | NL/EN dictionaries, `translate`, date/time formatters |
| `settings.ts` | Site settings read/write, `getLocale` |
| `categories.ts` | 8 categories with `colorVar` and SVG icon path |
| `audit.ts` | `audit()` writes to `AuditLog` |
| `notifications.ts` | Discord webhook embeds; settings stored in `Setting` key `notifications` (never exposed publicly) |
| `revisions.ts` | Create and apply revisions for media/journal |
| `types.ts` | `PersonLite` type |

---

## 10. Styling system

- `src/app/globals.css` defines the palette as CSS variables in `:root` and `.dark`, plus
  component classes and Leaflet containment rules.
- `tailwind.config.ts` maps those variables to Tailwind colour tokens and defines fonts,
  `maxWidth.shell` (78rem), `maxWidth.prose` (44rem), a small radius scale and `shadow-lift`.
- Fonts are loaded with `next/font/google` in `src/app/layout.tsx`: Fraunces, Nunito Sans,
  JetBrains Mono.
- Category colours are separate CSS variables (`--cat-*`) with light and dark values.

See [`12-styling-thema.md`](12-styling-thema.md) for the palette tables.

---

## 11. Deployment architecture

- `Dockerfile`: multi-stage (`deps` → `builder` → `runner`), Node 22 Alpine, Next.js
  `standalone` output, non-root `nextjs` user, port 3000.
- `docker-compose.yml`:
  - `db`: `postgres:16-alpine`, internal network, healthcheck, `travelhub_db` volume.
  - `app`: built from the repo, depends on `db` healthy, `travelhub_media` volume at
    `/app/storage`, host port `${APP_PORT:-3100}` → 3000, healthcheck on `/api/health`,
    `TZ=Europe/Brussels`.
- The app is deployed by copying a source tarball to `~/travel-hub` on the host and running
  `docker compose build app && docker compose up -d app`.
- A separate development stack (`docker-compose.dev.yml`) runs from `~/travel-hub-dev` on
  port 3200 with its own database and media volumes, copied from production with
  `scripts/dev-copy-prod.sh`. It is LAN-only and not routed through Cloudflare.
- `next.config.ts` sets `output: "standalone"`, `images.unoptimized`, and security headers
  (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## 12. Scripts

| Script | Purpose |
|---|---|
| `scripts/sample-china-trip.mjs` | Generates the VIVES China 2027 sample trip (23 moments, 47 images, cover). `DRY=1` previews only. Idempotent by event title. |
| `scripts/demo-trip.mjs`, `demo-cover.mjs` | Older demo generators, useful as templates |
| `scripts/make-icons.cjs` | Generates `icon.png` and `apple-icon.png` from SVG |
| `scripts/screenshots.mjs` | Playwright screenshots in light and dark mode |
| `scripts/bookstack.py` | Sync `docs/*.md` (Dutch chapters + English handoff docs) to BookStack |
| `scripts/seed-owner.mjs`, `seed-owner.sql` | Seed the Hub Owner (credentials from `SEED_OWNER_PASSWORD`) |
| `scripts/dev-copy-prod.sh` | Copies the production DB and media volume into the dev stack |
| `scripts/backup.sh` | Daily DB + media backup with 14-day retention (cron on host) |
| `scripts/cleanup-media.sh` | Finds/removes media files without a DB row (dry-run default) |
| `scripts/deploy.sh` | Local check → tarball → host build/up → health check for prod or dev |
| `scripts/*.sh` | API smoke tests against a live instance (require `TEST_OWNER_PASSWORD`) |
| `tests/*.test.ts` | Unit tests: Zod patch schemas, i18n, categories, geocoding |

---

## 13. Known architectural gaps

- Legacy models and APIs remain alongside the timeline model; removing them needs an
  explicit decision from the owner.
- The automated suite covers pure modules only; API routes are still verified by the manual
  shell smoke scripts.
- API error messages are still Dutch.
- Legacy models/APIs (`TripDay`, `Activity`, `Location`, `TripLocation`, `JournalEntry`, `Revision`) are still present.
- The dev stack holds a copy of production data; keep it LAN-only.

See [`TODO.md`](TODO.md) for the full list and priorities.
