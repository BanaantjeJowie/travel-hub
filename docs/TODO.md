# TODO

Remaining tasks, known bugs, technical debt and suggested next steps. Priorities are
suggestions; confirm with the owner before starting anything that changes behaviour.

_Last updated: 2026-12-28, after the Impeccable accessibility/UX pass._

---

## Done in the 2026-12-27 maintenance round

- Removed hard-coded seed/test passwords from `.env.example`, `prisma/seed.ts` and all
  scripts; scripts now require `SEED_OWNER_PASSWORD`, `TEST_OWNER_PASSWORD` or
  `OWNER_PASSWORD` from the environment. `scripts/seed-owner.sql` uses `pgcrypto` with a
  psql variable instead of a committed bcrypt hash.
- Added the initial Prisma migration (`prisma/migrations/00000000000000_init`) and
  documented the migration workflow.
- Removed dead code: `src/components/media-grid.tsx`, `src/components/resumable-uploader.tsx`,
  `src/lib/rate-limit.ts`, `/api/upload/chunk`, `/api/upload/complete`.
- Added unit tests in `tests/` (`npm test`), wired into CI.
- Translated the admin UI (pages, dashboard, review queue, trip settings, users, people,
  invites, locations and forms) to Dutch/English via the existing `i18n.ts` dictionaries.
- CI and Docker builds retry once on the known `next/font` Google Fonts fetch flake.
- Fixed stale docs and synced BookStack, including the English handoff docs.
- Deployed the maintenance round to production; set `NEXTAUTH_URL=https://travelhub.banaantjejowie.com`
  and marked the baseline migration as applied on the host database.
- Created a development stack on the host (`~/travel-hub-dev`, port 3200) that runs as a
  copy of production (own DB/media volumes, copied with `scripts/dev-copy-prod.sh`).
- Rate limiting (login/registratie/wachtwoord/uploads), magic-byte uploadvalidatie,
  sessie-invalidatie via `sessionVersion`, ESLint in CI, auditzoekfunctie.
- Back-upautomatisering (`scripts/backup.sh` + dagelijkse cron) en geslaagde hersteltest;
  `scripts/cleanup-media.sh`; `scripts/deploy.sh`.
- Publieke UX: zoeken/filteren in momenten, reisstatistieken, print/PDF, GPX-export,
  momenten op persoonsprofielen en klikbare reizigersnamen.
- Discord-notificaties met configureerbare webhook (Beheer → Site) en accountaanvragen
  (`/request-account`, `/admin/requests`, rate limited).

## Done in the 2026-12-28 Impeccable critique pass

- `format*` helpers pinned to `Europe/Brussels`.
- AA contrast tokens for light/dark, `on-signal` button text, darkened category colours, `danger` error colour, 11px minimum microtext, balanced/pretty text wrapping.
- Accessible map (clustered pins with count badges, keyboard markers, wheel zoom after focus, places list), filter-aware map and counts, clear-filters action.
- Skip link, keyboard accessible uploads (sr-only inputs), lightbox focus trap/restore, larger tap targets, mobile menu Escape/focus handling, active nav state.
- Uploads/traveler changes use `router.refresh()`; delete confirmations; touch-visible photo delete; local draft and hero shortcut for a new moment; split visitor/editor help.
- Metadata/Open Graph for trips and people, branded 404, homepage/login copy, print header, hidden zero entries, responsive grids, footer spacing, locale-aware distances.
- NL/EN toggle documented as interface language; account-request API errors follow the selected locale.
- Detector run: 0 findings on all 7 public pages (dev full run; production spot-check on home, trip, person and request-account).

### Known limitation / deliberate choice

- Trip content (titles, stories, captions) is not translated by the EN toggle; only the interface is localised.
- The example trip `vives-china-2027-itinerary` keeps its March 2027 dates and generated illustration images by product decision.

---

## P0 — Do first

### 1. Decide the fate of legacy models and APIs

The following are still in the schema and codebase but are not used by the main timeline UI:

- Models: `TripDay`, `Activity`, `Location`, `TripLocation`, `JournalEntry`, `Revision`.
- APIs: `/api/trips/[id]/days`, `/api/trips/[id]/days/[dayId]/activities`,
  `/api/trips/[id]/locations`, `/api/trips/[id]/journal`, `/api/journal/[id]`,
  `/api/journal/[id]/submit`, `/api/journal/[id]/review`, `/api/locations`,
  `/api/locations/[id]`, `/api/trips/[id]/media`, `/api/media/[id]/submit`,
  `/api/media/[id]/review`, `/api/revisions/[id]`.
- Admin pages: `/admin/locations`, and the journal/revision sections of `/admin/review`.

Ask the owner whether to remove them or keep them for compatibility. Removing them is a
breaking change and needs a migration plan (including dropping tables/columns on the host).

---

## P1 — High value

### 2. Expand the automated test suite

`npm test` now covers the Zod patch schemas, i18n dictionaries, categories and the
geocoding throttle/cache. Still missing:

- RBAC helpers (`src/lib/rbac.ts`).
- Media pipeline (Sharp variants, EXIF parsing).
- An API integration test for the event lifecycle (create → upload → submit → review);
  requires a test database and a test runner setup beyond the current pure-unit suite.

Keep the shell smoke scripts as manual checks.

### 3. Improve the trip settings interface

The owner asked for *"a better interface and more freedom when editing the properties of a
travel like the title etc"*. `trip-settings.tsx` is functional but dense (~24 KB). Consider:

- Grouping fields into clearer sections (basics, dates, location, publication, author).
- Inline validation and clearer error messages.
- A dedicated travelers section with the same quick-add UX as the timeline.
- Confirmation before archiving or deleting.

### 4. Mobile responsiveness follow-up

A responsiveness pass was done, but the owner reported issues on mobile before. Re-check at
390px and 360px widths:

- The timeline editor forms and media grid.
- The map height and pin tap targets.
- The admin navigation and tables.
- The lightbox controls.

### 5. Map improvements

- Cluster pins when many moments share a location.
- Optional filter by category or day.
- A "fit all" button after the user pans away.
- Consider a self-hosted tile option if Esri usage becomes a concern (must stay free).

### 6. Media management

- Video thumbnails are not generated (`thumbKey` is null for videos). Generate a poster frame
  with ffmpeg or a similar free tool if available.
- Bulk edit and bulk delete of media.
- Show upload progress per file.
- Consider streaming large files instead of reading them fully into memory in
  `/api/media/[id]/file`.

### 7. People and account improvements

- Users can now edit their own name, email and password from `/account` (done).
- Let users link their account to an existing `Person` profile themselves (currently admin
  only).
- Person profile: show published contributions, not only trip history.

### 8. Homepage and featured trip polish

- Preview the featured trip card in `/admin/site`.
- Allow reordering or pinning multiple trips.
- Add an optional homepage hero image separate from the featured trip cover.

---

## P3 — Lower priority / future ideas

### 9. Export

- PDF export of a trip as a photobook or document (mentioned in the original design as a
  later feature).
- GPX export of the route.

### 10. Offline / PWA

- Make selected trip content available offline (original design, later phase).

### 11. Notifications

- Notify trip managers when a contribution is submitted for review.

### 12. Statistics

- Summarise trips, countries, cities and locations on the homepage or a stats page.

### 13. Trip templates

- Start a new trip from an existing structure.

### 14. Reactions and favourites

- Optional interaction on published content.

### 15. AI features

- Later: describe photos, group them or suggest metadata. Must use free/self-hosted models
  only, per the owner's free-API rule.

---

## Known bugs and quirks

| Item | Detail | Status |
|---|---|---|
| Docker/CI build font fetch flake | `next/font` occasionally fails fetching Google Fonts during the build (`TypeError: Cannot read properties of null (reading '1')` in `@next/font/dist/google/loader.js`). CI and the Dockerfile now retry the build once. | Mitigated |
| `owner1` account active | The original `owner@travelhub.local` account was temporarily re-enabled during the sample-trip run and is currently active. Decide whether it should be deactivated. | Open |
| `trip-timeline.tsx` size | ~38 KB single component; consider splitting the moment card and editor into separate components. | Tech debt |
| `trip-settings.tsx` size | ~24 KB; see P2 item 4. | Tech debt |
| Stale smoke scripts | Some `scripts/*.sh` assertions still reference old demo trips/ids and fail with 404 on the current dataset. They are manual diagnostics, not CI tests. | Tech debt |
| No `eslint` config | `npm run lint` (`next lint`) has no config file; ESLint is not in `devDependencies`. | Tech debt |

---

## Suggested order for Hermes

1. P0 item 1 — decide on legacy models/APIs with the owner.
2. P1 item 2 — expand tests.
3. P1 item 3 — verify backup/restore.
4. P2 item 4 — trip settings interface.
5. P2 item 5 — mobile responsiveness follow-up.
