# AGENTS.md — Instructions for AI coding agents

This file tells any AI coding agent how to work on Travel Hub. Read it together with
[`HANDOFF.md`](HANDOFF.md) before making changes.

---

## 1. Project in one paragraph

Travel Hub is a self-hosted, personal Polarsteps: a hub with multiple trips, where each trip
is one page with an introduction, practical info, a route map and a single timeline of
moments with photos and videos. Publishers edit the trip in place. It is built with Next.js
15 (App Router), React 19, TypeScript, Tailwind CSS 3, PostgreSQL 16, Prisma 7, Auth.js v5,
Sharp, exifr and Leaflet, and deployed with Docker Compose on the owner's Docker server.

---

## 2. Non-negotiable rules

1. **Never push to GitHub without the owner's explicit approval.**
2. **Never commit secrets, credentials, tokens or `.env` files.** Production configuration
   lives in `~/travel-hub/.env` on the Docker host.
3. **Never use local Docker.** All builds and deployments happen on the Docker host
   `bananafin@192.168.0.115` (see `HANDOFF.md` §5.3).
4. **Only forever-free external services.** No paid, metered, trial or key-requiring APIs.
   The current external services are Esri World Street Map tiles and OpenStreetMap Nominatim.
5. **Do not add a Copilot co-author trailer to commits.** The owner removed Copilot from the
   contributor list deliberately.
6. **Do not change application behaviour as part of documentation, cleanup or refactoring
   work** unless the task explicitly asks for it.
7. **Do not remove legacy models or APIs** (`TripDay`, `Activity`, `Location`,
   `TripLocation`, `JournalEntry`, `Revision` and their routes) without asking the owner.
8. **Do not translate the Dutch `docs/00`–`docs/12` chapters** unless asked. They are the
   user-facing documentation and are synced to BookStack.
9. **Do not invent history or requirements.** If something is unclear, check `HANDOFF.md`,
   `docs/DECISIONS.md` and the code, or ask the owner.

---

## 3. Architecture at a glance

```
src/
  app/
    (public)/        Public pages: home, travels, travels/[slug], people, people/[slug], account
    admin/           Admin area: dashboard, trips, review, people, locations, users, invites, audit, site
    api/             Route handlers (auth, trips, events, media, people, travelers, settings, …)
    login/, invite/  Auth pages
    layout.tsx       Root layout: fonts, theme script
    globals.css      CSS variables (light/dark), component classes, Leaflet fixes
  components/        Client components (trip-timeline, trip-map, lightbox, travelers-panel, …)
  lib/               db, auth, rbac, http, validation, media, storage, geocode, i18n, settings,
                     categories, audit, revisions, types
  types/             TypeScript augmentations
prisma/
  schema.prisma      Data model
  seed.ts            Seed script
scripts/             Helper scripts (sample trip, screenshots, BookStack sync, smoke tests)
docs/                Documentation (Dutch chapters + English handoff docs)
```

Full detail: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### Key modules

| Module | Responsibility |
|---|---|
| `src/lib/rbac.ts` | All authorization helpers (`getSessionUser`, `canManageTrip`, `canPublishToTrip`, `canViewTrip`, `isHubAdmin`, `isHubOwner`, `require*`) |
| `src/lib/validation.ts` | Zod schemas, including the `*PatchSchema` variants |
| `src/lib/media.ts` | Upload processing: MIME detection, Sharp variants, EXIF extraction |
| `src/lib/storage.ts` | File storage under `MEDIA_ROOT` with path-traversal protection |
| `src/lib/geocode.ts` | Nominatim forward/reverse geocoding, throttled and cached |
| `src/lib/i18n.ts` | NL/EN dictionaries, `translate()`, date formatting |
| `src/lib/settings.ts` | Site settings (`locale`, homepage text, featured trip) |
| `src/lib/categories.ts` | The 8 timeline categories with colours and SVG icons |
| `src/components/trip-timeline.tsx` | The core timeline editor/viewer |
| `src/components/trip-map.tsx` | Leaflet map, `FitBounds`, `TrailArrows`, category pins |

---

## 4. Coding standards and conventions

### TypeScript and React

- Strict TypeScript (`strict: true`). No `any` unless unavoidable; prefer explicit types.
- Next.js App Router. Server components by default; add `"use client"` only where needed.
- Route handlers use `NextResponse` and the helpers in `src/lib/http.ts`
  (`jsonError`, `handleError`, `clientIp`).
- Dynamic route params are `Promise<{ id: string }>` in Next.js 15 — always `await ctx.params`.
- Use the `@/` path alias for imports from `src/`.
- Keep components focused. `trip-timeline.tsx` is large (~38 KB) and is the main editor; be
  careful with changes there and test both the viewer and publisher paths.

### API routes

- Every protected route must call the RBAC helpers **before** any database operation.
  Hiding UI buttons is not authorization.
- Wrap handlers in `try { … } catch (err) { return handleError(err); }`.
- Validate input with Zod from `src/lib/validation.ts`.
- Record important actions with `audit()` from `src/lib/audit.ts`.
- Return `{ error: "…" }` with an appropriate status on failure.

### Validation (important)

- **Zod 4's `.partial()` still applies `.default()` values.** Never use `.partial()` on a
  schema that has defaults for PATCH handlers. Define a separate `*PatchSchema` with every
  field `.optional()` and no `.default()` (see `tripPatchSchema`, `personPatchSchema`).
- Error messages in the API are currently in Dutch. Keep that consistent unless doing an
  explicit i18n task.

### Database

- Prisma 7 with `@prisma/adapter-pg`. The datasource URL lives in `prisma.config.ts` and
  `DATABASE_URL`, not in `schema.prisma`.
- Run `npx prisma generate` after every schema change.
- The baseline lives in `prisma/migrations/00000000000000_init`. For new schema changes,
  create a migration (`prisma migrate dev`, or `prisma migrate diff` when no database is
  available). On the existing host database the baseline must be marked applied once
  (`prisma migrate resolve --applied 00000000000000_init`); until then, apply SQL files
  piped into `psql` (see `HANDOFF.md` §5.4). Never inline SQL with double quotes over SSH.
- Use `cuid()` ids (Prisma default). Slugs are lowercase, hyphenated, validated by
  `slugSchema`.

### Media

- Originals are kept; Sharp generates `thumbs/` (480px) and `web/` (1920px) WebP variants.
- Covers are 2400×1350 WebP; avatars are 512×512 WebP.
- Serve media through `/api/media/[id]/file?v=thumb|web|original`. The route enforces access
  control and supports HTTP Range requests (required for video).
- Max upload size is 200 MB (`MAX_UPLOAD_BYTES`).

### Styling

- Tailwind CSS 3 with `darkMode: "class"`.
- Colours are CSS variables in `src/app/globals.css`, mapped to Tailwind tokens in
  `tailwind.config.ts`: `paper`, `surface`, `inverse`, `inverse-fg`, `ink-50..950`,
  `signal`, `signal-soft`, `signal-deep`, `moss`, `moss-soft`.
- Reusable component classes: `.shell`, `.display`, `.card`, `.card-hover`, `.panel`,
  `.btn-primary`, `.btn-ghost`, `.btn-quiet`, `.field`, `.label`, `.chip`, `.status`, `.link`.
- Category colours are CSS variables `--cat-start`, `--cat-transport`, `--cat-hotel`,
  `--cat-food`, `--cat-sightseeing`, `--cat-activity`, `--cat-business`, `--cat-end`, with
  light and dark values.
- Fonts: Fraunces (display), Nunito Sans (body), JetBrains Mono (labels/metadata).
- Do not introduce a second design language. Extend the existing tokens and classes.
- No emoji as icons or decoration. Use inline SVG (see `LogoMark`, category icons).
- No decorative eyebrow labels above headings; headings carry the hierarchy.

### Internationalization

- `src/lib/i18n.ts` holds the `nl` and `en` dictionaries and `translate()`.
- Client components use `useLocale()` from `src/components/locale-provider.tsx`.
- Server components call `getLocale()` from `src/lib/settings.ts` and `translate(locale, key)`.
- The visitor's choice is stored in `localStorage` under `th-locale`; the admin setting is
  only the default.
- When adding a UI string, add it to both dictionaries and use a `DictKey`.
- The admin UI is translated too; API error messages remain Dutch (see `docs/TODO.md`).

### Theme

- `ThemeToggle` toggles the `.dark` class on `<html>` and stores `th-theme` in
  `localStorage`. An inline script in `src/app/layout.tsx` applies it before first paint.
- `body { overflow-x: clip }` is intentional — do not change it to `hidden`, or the sticky
  header stops working.

### Leaflet

- The map is client-only (`dynamic(() => import("./trip-map"), { ssr: false })`).
- `MapContainer`'s `center`/`zoom` only apply on mount. Use the `FitBounds` child with
  `useMap()` + `fitBounds` to fit all points.
- Memoize the points array (`mapPoints` in `trip-timeline.tsx`) or the map refits on every
  render.
- Leaflet panes use z-index 400–700 and will paint over the sticky header unless contained.
  `globals.css` sets `.leaflet-container { z-index: 0; isolation: isolate }` and clamps pane
  z-index. Do not remove those rules.

### Dialogs and portals

- The header uses `backdrop-blur`, which traps `position: fixed` descendants. Dialogs opened
  from the header (e.g. the help dialog) must render through `createPortal` to
  `document.body`.

---

## 5. Design and UX guidelines

- The product is an **Operate/Experience** surface: the timeline and photos lead, chrome
  recedes. Prioritise scanability, clear hierarchy and large media.
- One timeline per trip. Do not reintroduce tabs for photos, journal or locations.
- Photos must be viewable fullscreen (lightbox) and large in the timeline.
- Every moment can have a category; the category colour and icon must be consistent across
  the timeline dot, the badge and the map pin.
- Map and timeline are linked in both directions: pin → card, location text → map.
- The ghost trail must show direction (arrows).
- Keep the scroll progress bar and back-to-top button.
- Mobile-first responsiveness: verify at ~390px width as well as desktop.
- Accessibility: semantic HTML, labels on inputs, `aria-label` on icon buttons, keyboard
  support in the lightbox and dialogs, visible focus states, sufficient contrast.
- Copy is specific and plain. No marketing filler, no emoji decoration.

---

## 6. Testing and validation

Unit tests use the built-in Node test runner via `tsx`: `npm test` runs `tests/*.test.ts`.
The minimum validation for any change:

1. `npx prisma generate` if the schema changed.
2. `npm run lint`.
3. `npm run typecheck` (`tsc --noEmit`).
4. `npm test`.
5. `npm run build` (`next build`).
4. For UI changes: deploy to the host and check the affected page in a browser (the previous
   agent used Playwright scripts in `scripts/`, e.g. `screenshots.mjs`).
5. For API changes: exercise the endpoint, including the unauthorized case (expect 401/403).

Existing shell smoke scripts in `scripts/` (`smoke.sh`, `authz-test.sh`,
`event-publish-test.sh`, `new-event-test.sh`, `timeline-test.sh`, `workflow-test.sh`,
`revision-test.sh`) run against a live instance and read credentials from the environment
(`TEST_OWNER_EMAIL`, `TEST_OWNER_PASSWORD`); no passwords are stored in the repo. They are
not part of CI.

CI (`.github/workflows/ci.yml`) runs `npm ci`, `prisma generate`, `typecheck`, `test` and
`build` on Node 22 with dummy environment variables. The build step retries once to absorb
the known `next/font` Google Fonts fetch flake. Keep it green.

When adding tests, prefer focused cases for behaviour you introduce or fix, in existing test
files where possible.

---

## 7. Things agents must not change without approval

- The data model's core entities (`User`, `Person`, `Trip`, `TripMember`, `TripTraveler`,
  `TimelineEvent`, `EventTraveler`, `Media`) and their relationships.
- The RBAC rules in `src/lib/rbac.ts` and the role names.
- The approval workflow states and transitions.
- The colour palette and typography (the owner chose them after rejecting an earlier palette).
- The deployment topology: Docker host, production on port 3100 (`~/travel-hub`), development on port 3200 (`~/travel-hub-dev`, `docker-compose.dev.yml`, LAN-only copy of production), no local Docker.
- The choice of external services (free and keyless only).
- The Dutch documentation chapters and their BookStack sync.
- The public URL structure (`/travels/[slug]`, `/people/[slug]`, `/admin/...`).
- Git history and branches. Do not rewrite history or force-push.

---

## 8. Common tasks

### Add a field to a model

1. Edit `prisma/schema.prisma`.
2. `npx prisma generate`.
3. Add a migration under `prisma/migrations/` or, while the baseline is not yet marked
   applied, a SQL file applied on the host (see `HANDOFF.md` §5.4).
4. Update `src/lib/validation.ts` (both the create schema and the `*PatchSchema` if needed).
5. Update the API route and the relevant component.
6. Typecheck, build, deploy, verify.

### Add a UI string

1. Add the key to both `nl` and `en` in `src/lib/i18n.ts`.
2. Use `t("key")` in client components or `translate(locale, "key")` in server components.

### Add a category

1. Add it to `CATEGORIES` in `src/lib/categories.ts` with a `labelKey`, `colorVar` and icon.
2. Add the label to both dictionaries.
3. Add the CSS variable in `:root` and `.dark` in `src/app/globals.css`.

### Sync documentation to BookStack

On the Docker host, with `BOOKSTACK_URL` and `BOOKSTACK_TOKEN` set:

```bash
cd ~/travel-hub/docs-sync && python3 bookstack.py
```

The script expects a `docs/` subfolder relative to the working directory and updates every
page in the book "Travel Hub" inside the shelf "Projecten" — the 13 Dutch chapters plus the
English handoff docs (`ARCHITECTURE.md`, `DECISIONS.md`, `TODO.md`, `HANDOFF.md`,
`AGENTS.md`). When adding a doc that must be published, register it in the chapter list at
the top of `scripts/bookstack.py`.

---

## 9. Where to look first

- Current state and history: [`HANDOFF.md`](HANDOFF.md)
- Architecture: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Why things are the way they are: [`docs/DECISIONS.md`](docs/DECISIONS.md)
- What to do next: [`docs/TODO.md`](docs/TODO.md)
- Original Dutch design: [`docs/00-ontwerp.md`](docs/00-ontwerp.md)
- Dutch changelog: [`docs/11-beslissingen.md`](docs/11-beslissingen.md)
