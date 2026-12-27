# TODO

Remaining tasks, known bugs, technical debt and suggested next steps. Priorities are
suggestions; confirm with the owner before starting anything that changes behaviour.

---

## P0 — Do first

### 1. Introduce a Prisma migration baseline

There is no `prisma/migrations/` directory. The schema is applied with `prisma db push`
locally and with hand-written SQL on the host. This makes schema changes hard to reproduce
and easy to get wrong.

- Create an initial migration that matches the current live schema.
- Document the migration workflow in `docs/10-ontwikkeling.md` and `HANDOFF.md`.
- Keep the SQL-file workflow as a fallback for the existing host database.

### 2. Fix `NEXTAUTH_URL` for the public hostname

The host `.env` has `NEXTAUTH_URL=http://192.168.0.115:3100`, but
`https://travelhub.banaantjejowie.com` is live and returns 200. Auth.js uses `NEXTAUTH_URL`
for callback URLs; logging in through the public hostname may redirect to the LAN address.

- Confirm with the owner which hostname is canonical.
- Set `NEXTAUTH_URL` to the public hostname (or make it configurable per environment).
- Restart the app container and verify login through the public URL.

### 3. Decide the fate of legacy models and APIs

The following are still in the schema and codebase but are not used by the main timeline UI:

- Models: `TripDay`, `Activity`, `Location`, `TripLocation`, `JournalEntry`, `Revision`.
- APIs: `/api/trips/[id]/days`, `/api/trips/[id]/days/[dayId]/activities`,
  `/api/trips/[id]/locations`, `/api/trips/[id]/journal`, `/api/journal/[id]`,
  `/api/journal/[id]/submit`, `/api/journal/[id]/review`, `/api/locations`,
  `/api/locations/[id]`, `/api/trips/[id]/media`, `/api/media/[id]/submit`,
  `/api/media/[id]/review`, `/api/revisions/[id]`.
- Admin pages: `/admin/locations`, and the journal/revision sections of `/admin/review`.

Ask the owner whether to remove them or keep them for compatibility. Removing them is a
breaking change and needs a migration plan.

---

## P1 — High value

### 4. Finish i18n coverage of the admin UI

The visitor-facing site and the trip timeline are translated, but most admin components and
pages are hard-coded Dutch:

- `users-admin.tsx`, `people-admin.tsx`, `review-queue.tsx`, `trip-create-form.tsx`,
  `invites-admin.tsx`, `locations-admin.tsx`, `invite-form.tsx`.
- Admin pages: `/admin/trips`, `/admin/people`, `/admin/users`, `/admin/invites`,
  `/admin/audit`, `/admin/locations`, `/admin/review`, `/admin` dashboard.
- `trip-settings.tsx` is also largely Dutch.
- API error messages are Dutch (acceptable for now, but note it).

Add keys to both dictionaries in `src/lib/i18n.ts` and use `useLocale()` / `translate()`.

### 5. Remove or wire up unused code

- `src/components/media-grid.tsx` — no importers.
- `src/components/resumable-uploader.tsx` — no importers.
- `src/lib/rate-limit.ts` — no importers.
- `/api/upload/chunk` and `/api/upload/complete` — chunked upload routes not used by the UI.

Either delete them or connect them to a real feature (e.g. resumable uploads for large
videos). Deleting is a cleanup; confirm with the owner first.

### 6. Add a minimal automated test suite

There is no unit or integration test framework. CI only runs typecheck and build.

- Add focused tests for the RBAC helpers, the Zod patch schemas, the geocoding throttle/cache
  and the media pipeline.
- Add an API integration test for the event lifecycle (create → upload → submit → review).
- Keep the existing shell smoke scripts as manual checks.

### 7. Verify the backup and restore procedure

`docs/07-backup-herstel.md` describes database and media backups, but the procedure has not
been tested end to end. Run a restore into a scratch database/volume and document the result.

---

## P2 — Medium value

### 8. Improve the trip settings interface

The owner asked for *"a better interface and more freedom when editing the properties of a
travel like the title etc"*. `trip-settings.tsx` is functional but dense (~24 KB). Consider:

- Grouping fields into clearer sections (basics, dates, location, publication, author).
- Inline validation and clearer error messages.
- A dedicated travelers section with the same quick-add UX as the timeline.
- Confirmation before archiving or deleting.

### 9. Mobile responsiveness follow-up

A responsiveness pass was done, but the owner reported issues on mobile before. Re-check at
390px and 360px widths:

- The timeline editor forms and media grid.
- The map height and pin tap targets.
- The admin navigation and tables.
- The lightbox controls.

### 10. Map improvements

- Cluster pins when many moments share a location.
- Optional filter by category or day.
- A "fit all" button after the user pans away.
- Consider a self-hosted tile option if Esri usage becomes a concern (must stay free).

### 11. Media management

- Video thumbnails are not generated (`thumbKey` is null for videos). Generate a poster frame
  with ffmpeg or a similar free tool if available.
- Bulk edit and bulk delete of media.
- Show upload progress per file.
- Consider streaming large files instead of reading them fully into memory in
  `/api/media/[id]/file`.

### 12. People and account improvements

- Let users edit their own name and password from `/account` (currently only the hub admin
  can change them).
- Let users link their account to an existing `Person` profile themselves (currently admin
  only).
- Person profile: show published contributions, not only trip history.

### 13. Homepage and featured trip polish

- Preview the featured trip card in `/admin/site`.
- Allow reordering or pinning multiple trips.
- Add an optional homepage hero image separate from the featured trip cover.

---

## P3 — Lower priority / future ideas

### 14. Export

- PDF export of a trip as a photobook or document (mentioned in the original design as a
  later feature).
- GPX export of the route.

### 15. Offline / PWA

- Make selected trip content available offline (original design, later phase).

### 16. Notifications

- Notify trip managers when a contribution is submitted for review.

### 17. Statistics

- Summarise trips, countries, cities and locations on the homepage or a stats page.

### 18. Trip templates

- Start a new trip from an existing structure.

### 19. Reactions and favourites

- Optional interaction on published content.

### 20. AI features

- Later: describe photos, group them or suggest metadata. Must use free/self-hosted models
  only, per the owner's free-API rule.

---

## Known bugs and quirks

| Item | Detail | Status |
|---|---|---|
| Docker build font fetch flake | `next/font` occasionally fails fetching Google Fonts inside the Docker build (`TypeError: Cannot read properties of null (reading '1')` in `@next/font/dist/google/loader.js`). Retry the build. | Known, not a code bug |
| `owner1` account active | The original `owner@travelhub.local` account was temporarily re-enabled during the sample-trip run and is currently active. Decide whether it should be deactivated. | Open |
| Public hostname vs `NEXTAUTH_URL` | See P0 item 2. | Open |
| `docs/12-styling-thema.md` says theme is stored under `theme` | The code uses `th-theme`. | Doc fix needed |
| `docs/02-architectuur.md` says OpenStreetMap tiles | The map uses Esri World Street Map tiles. | Doc fix needed |
| `docs/06-gebruikers.md` calls `demo-alpen` a public sample trip | It is now private and archived; the public sample is `vives-china-2027-itinerary`. | Doc fix needed |
| `README.md` says "12 chapters" | There are 13 chapters (`00`–`12`). | Doc fix needed |
| `docs/04-netwerk-cloudflare.md` says no tunnel configured | The public hostname returns 200. Verify with the owner. | Open |
| `trip-timeline.tsx` size | ~38 KB single component; consider splitting the moment card and editor into separate components. | Tech debt |
| `trip-settings.tsx` size | ~24 KB; see P2 item 8. | Tech debt |
| No `eslint` config | `npm run lint` (`next lint`) has no config file; ESLint is not in `devDependencies`. | Tech debt |
| `scripts/screenshots.mjs` hard-codes the seeded owner password | It is a local helper, not production code, but avoid committing real credentials. | Note |
| `scripts/seed-owner.sql` contains a bcrypt hash for the default password | Default seed credential; change it in production. | Note |

---

## Suggested order for Hermes

1. P0 item 1 — Prisma migration baseline.
2. P0 item 2 — `NEXTAUTH_URL` and public hostname.
3. P0 item 3 — decide on legacy models/APIs with the owner.
4. P1 item 5 — remove or wire up unused code.
5. P1 item 4 — finish admin i18n.
6. P1 item 6 — minimal test suite.
7. P2 item 8 — trip settings interface.
8. P2 item 9 — mobile responsiveness follow-up.

Fix the stale documentation lines in the "Known bugs and quirks" table along the way.
