# Decisions

Architectural and technical decisions made during the development of Travel Hub, with the
reasoning behind them and the alternatives that were rejected. The Dutch changelog in
[`11-beslissingen.md`](11-beslissingen.md) remains the chronological record; this document
explains *why*.

---

## D1 — One timeline per trip (the Polarsteps model)

**Decision:** Each trip is a single page with an introduction, practical info, a route map
and one continuous timeline of moments. There are no separate tabs for photos, journal or
locations. Publishers edit everything in place on that page.

**Why:** The original design had separate timeline, gallery, map and journal pages. The owner
rejected it: *"ik wil alles in 1 tijdlijn en bewerkbaar op 1 pagina als je publisher bent van
deze reis … ik wil gewoon eigenlijk een beetje mijn eigen versie van polarsteps.com"*. A
single timeline matches how a trip is actually experienced and removes navigation between
fragments of the same story.

**Consequences:** `TimelineEvent` became the central content entity; `Media.eventId` links
photos and videos to moments; `Trip.intro` and `Trip.info` were added. The old subpages were
deleted. The legacy `TripDay`/`Activity`/`Location`/`JournalEntry` models were kept in the
schema for compatibility but are no longer used by the main UI.

**Rejected alternative:** Keeping the multi-tab structure and adding a timeline tab. It would
have preserved the old pages but contradicted the product direction.

---

## D2 — Travelers are separate from users and from access rights

**Decision:** A trip has a **traveler list** (`TripTraveler` → `Person`) that is independent
of accounts and permissions. Access is controlled separately by `TripMember` (→ `User` or
`Person`, with a `TripRole`). A traveler can be created on the fly by typing a name; no
account is needed. Event travelers (`EventTraveler`) can only be chosen from the trip's
traveler list.

**Why:** The owner wanted to record who came along without forcing everyone to register, and
wanted to attach travelers to individual moments. The first implementation conflated
"adding people" with "adding members with access"; the owner corrected this: *"i want to add
travelers to a travel with the quick possibility to add them if they're not in the system
already"* and *"only people that are first added to the travel can be added to cards"*.

**Consequences:** `/people` lists travelers (not only admin-created people). Quick-add
creates a `Person` with a unique slug. The trip settings page can edit the traveler list.

**Rejected alternative:** Requiring a `User` account for every traveler. Too much friction
and wrong for a personal travel journal.

---

## D3 — Approval is per trip, and can be turned off

**Decision:** `Trip.requireApproval` controls whether new moments start as `DRAFT` (needing
review) or publish immediately. The workflow is `DRAFT → PENDING → PUBLISHED | REJECTED`.
Approving an event also publishes its media.

**Why:** The original brief required approval by default. For a personal trip where the owner
is the only publisher, approval is unnecessary friction, so it is configurable per trip. The
sample China trip has `requireApproval = false`.

**Consequences:** `POST /api/trips/[id]/events` and `POST /api/events/[id]/media` check the
trip flag. `POST /api/events/[id]/submit` publishes immediately when approval is off.

---

## D4 — Media on a volume, metadata in PostgreSQL

**Decision:** Original files are stored on the `travelhub_media` Docker volume under
`MEDIA_ROOT` (`/app/storage`). PostgreSQL stores metadata and storage keys. Sharp generates
`thumbs/` (480px) and `web/` (1920px) WebP variants; originals are kept. Covers are
2400×1350 WebP; avatars are 512×512 WebP.

**Why:** Large binaries do not belong in a relational database. Keeping originals preserves
quality for fullscreen viewing and future exports; WebP variants keep the timeline fast.

**Consequences:** Media is served through `/api/media/[id]/file?v=thumb|web|original`, which
enforces access control and supports HTTP Range requests. Backups must cover both the
database and the volume.

**Rejected alternative:** Storing blobs in PostgreSQL. Simpler backups, but poor performance
and database bloat.

---

## D5 — Free and keyless external services only

**Decision:** The only external services are Esri World Street Map tiles (map) and
OpenStreetMap Nominatim (geocoding). Both are free and require no API key. Nominatim requests
are throttled to one every 1.1 s, cached in memory for 24 h, sent with a custom User-Agent,
and time out after 8 s.

**Why:** The owner explicitly required it: *"i only want to use forever free api's, if you
use api's that are paid after a set of uses or time i want you to get an alternative"*.

**Consequences:** Any future integration must be free forever and keyless (or self-hosted).
Do not introduce Mapbox, Google Maps, paid geocoders or metered AI APIs.

**Rejected alternative:** Google Maps or Mapbox tiles. Better polish, but paid/metered.

---

## D6 — Visitor-facing language switch, admin sets the default

**Decision:** Visitors switch between Dutch and English with a button in the header. The
choice is stored in `localStorage` (`th-locale`). The admin page `/admin/site` only sets the
**default** language for new visitors.

**Why:** The first implementation put the language switch only in the admin area, so visitors
saw Dutch with no way to change it. The owner corrected this: *"i need the user or visitor to
be able to choose if they want the page in english or dutch. the panel in the admin is for
setting the default language."*

**Consequences:** `LocaleProvider` is a client context seeded with the server default and
overridden by `localStorage`. Server components use `getLocale()` + `translate()`.

**Known gap:** Much of the admin UI is still hard-coded Dutch. See `TODO.md`.

---

## D7 — Theme and locale are client-side preferences

**Decision:** Light/dark theme (`th-theme`) and language (`th-locale`) are stored in
`localStorage`. An inline script in the root layout applies the theme before first paint to
avoid a flash.

**Why:** These are per-device preferences, not account settings. No database round-trip is
needed, and the site works for anonymous visitors.

**Rejected alternative:** Storing preferences on the `User` record. It would not work for
visitors and would add a request to every page.

---

## D8 — Zod patch schemas must not use `.partial()`

**Decision:** PATCH handlers use dedicated `*PatchSchema` objects where every field is
`.optional()` and no field has `.default()`. Currently `tripPatchSchema` and
`personPatchSchema`.

**Why:** Zod 4's `.partial()` still applies `.default()` values. `tripSchema.partial().parse({
isPublic: true })` returned `{ isPublic: true, countries: [], cities: [], timezone:
"Europe/Brussels", requireApproval: true }`, silently wiping those columns on every trip
PATCH. This was a real production bug that made the sample trip disappear from the public
site.

**Consequences:** Any new schema with defaults that is used for PATCH needs its own patch
variant. `locationSchema` and `journalSchema` have no defaults and are safe.

**Rejected alternative:** Removing defaults from the create schemas. That would push default
handling into every route handler.

---

## D9 — Leaflet needs explicit bounds fitting and z-index containment

**Decision:** The map is loaded client-only. A `FitBounds` child component uses `useMap()` and
`fitBounds` to fit all points; `mapPoints` is memoized. `globals.css` sets
`.leaflet-container { z-index: 0; isolation: isolate }` and clamps Leaflet pane z-index.

**Why:** Two real bugs:

1. `MapContainer`'s `center`/`zoom` props only apply on mount, so the China trip map showed
   only Europe. `fitBounds` must run after the map exists.
2. Leaflet panes use z-index 400–700 and painted over the sticky header while scrolling.

**Consequences:** Do not remove the z-index rules or the `FitBounds` component. Memoize the
points array or the map refits on every render.

---

## D10 — `overflow-x: clip`, not `hidden`

**Decision:** `body` uses `overflow-x: clip`.

**Why:** `overflow-x: hidden` on `body` breaks `position: sticky` for the header. `clip`
prevents horizontal overflow without creating a scroll container.

---

## D11 — Dialogs opened from the header use a portal

**Decision:** The help dialog renders through `createPortal` to `document.body`.

**Why:** The header has `backdrop-blur`, which creates a containing block that traps
`position: fixed` descendants. Without the portal the dialog is clipped or mispositioned.

---

## D12 — Video needs HTTP Range support

**Decision:** `/api/media/[id]/file` handles `Range` requests and returns `206` with
`Content-Range`, `Accept-Ranges: bytes` and `Content-Length`; invalid ranges return `416`.

**Why:** Browsers require Range requests to play and seek video. Without them uploaded videos
showed a broken player.

**Consequences:** The route reads the whole file into memory before slicing. Acceptable for
the current scale; a streaming implementation would be better for very large videos.

---

## D13 — Prisma 7 with the `pg` driver adapter

**Decision:** Use `@prisma/adapter-pg` and `PrismaPg` in `src/lib/db.ts`; the datasource URL
lives in `prisma.config.ts` and `DATABASE_URL`, not in `schema.prisma`.

**Why:** Prisma 7 requires a driver adapter and no longer accepts a `url` in the datasource
block.

**Consequences:** Run `npx prisma generate` after schema changes. The Docker image copies
`node_modules/.prisma`, `node_modules/@prisma` and `node_modules/bcryptjs` into the runner
stage.

---

## D14 — Auth.js v5 with credentials and JWT sessions

**Decision:** Auth.js v5 (NextAuth) with a credentials provider, bcrypt password hashes
(cost 12), JWT sessions with a 14-day max age, and `trustHost: true`.

**Why:** The app is invite-only and self-hosted; there is no external identity provider.
JWT sessions avoid a session table.

**Consequences:** `getSessionUser()` re-reads the user and rejects inactive accounts, so
deactivating a user takes effect immediately even with a valid JWT.

---

## D15 — Invite-only registration

**Decision:** Accounts are created only through an invitation (`Invitation` table, token,
expiry, optional trip and role). `POST /api/register` validates the token.

**Why:** The original brief specified invite-only as the default. It keeps a personal hub
private.

---

## D16 — Roles: global and per trip

**Decision:** Global roles `HUB_OWNER`, `HUB_ADMIN`, `USER`; per-trip roles `TRIP_OWNER`,
`TRIP_ADMIN`, `PUBLISHER`, `PARTICIPANT`. All checks are server-side in `src/lib/rbac.ts`.

**Why:** The hub owner manages the platform and can add editors per trip. A trip owner does
not automatically get rights over other trips. Hiding UI buttons is not authorization.

---

## D17 — Categories with colour and icon

**Decision:** Eight categories (`start`, `transport`, `hotel`, `food`, `sightseeing`,
`activity`, `business`, `end`) defined in `src/lib/categories.ts`, each with a CSS colour
variable and an inline SVG icon. The same colour is used on the timeline dot, the badge and
the map pin.

**Why:** The owner asked for a visual indicator of what kind of moment it is: *"an indicator
to mark the event as a category with a corresponding color for example: start of travel,
transport like plane train car taxi etc, hotel stop, food stop, sightseeing or monument, end
of travel"*.

**Consequences:** Adding a category requires a `CATEGORIES` entry, dictionary labels and CSS
variables in both themes.

---

## D18 — Map and timeline are linked both ways

**Decision:** Clicking a map pin scrolls to the matching timeline card and highlights it.
Clicking the location text on a card scrolls back to the map and focuses the pin. The ghost
trail has direction arrows.

**Why:** The owner asked for clickable pins leading to the card, the reverse, and a sense of
direction on the trail: *"i need clickable pins on the map that lead to the corresponding
card in the timeline, i also need it to be reversible … There also needs to be a sense of
direction on the ghosttrail"*.

**Consequences:** `TripTimeline` keeps `activeId` state and passes it to `TripMap`; `FitBounds`
flies to the active point. `TrailArrows` redraws on zoom.

---

## D19 — Geocoding results in English

**Decision:** Nominatim requests use `accept-language=en`.

**Why:** The owner asked that locations on the map be translated to English.

**Consequences:** Reverse-geocoded names are English. Manually entered location names are
stored as typed.

---

## D20 — Site settings in a single `Setting` row

**Decision:** The `site` key in `Setting` stores `locale`, `homepageHeadline`,
`homepageSubheadline` and `featuredTripId` as JSON. Only a hub owner can change them.

**Why:** The owner wanted to configure the homepage and the featured trip. A single JSON row
avoids a schema change for each new setting.

**Consequences:** `getSiteSettings()` validates each field and falls back to defaults.

---

## D21 — Styling: CSS variables, teal/amber palette, Fraunces/Nunito Sans/JetBrains Mono

**Decision:** All colours are CSS variables in `globals.css`, mapped to Tailwind tokens.
Light theme: cool slate paper, white surface, teal signal, amber accent. Dark theme: deep
navy, dark blue surface, bright teal, amber. Fonts: Fraunces (display), Nunito Sans (body),
JetBrains Mono (labels).

**Why:** The owner asked for a full styling overhaul, dark mode, and then rejected the first
warm terracotta/espresso palette: *"Use another color palette for dark mode and for light
mode, i dont like it"*. The current palette was chosen and verified with screenshots.

**Consequences:** Do not introduce a second design language or hard-coded colours. Extend the
tokens.

---

## D22 — Impeccable polish rules

**Decision:** No decorative eyebrow labels above headings, no emoji as icons or logo, no
double elevation. The logo is an authored SVG (`LogoMark`).

**Why:** An Impeccable pass found these as generic AI-design tells. The owner asked to *"laat
er nu impeccable op los"*.

**Consequences:** Headings carry the hierarchy; icons are inline SVG; cards use a single
subtle shadow.

---

## D23 — Footer credits the owner's GitHub

**Decision:** The footer links `https://github.com/BanaantjeJowie` and credits the owner.

**Why:** The owner asked for it explicitly.

---

## D24 — BookStack documentation in a "Projecten" shelf

**Decision:** `scripts/bookstack.py` syncs the 13 Dutch chapters into the book "Travel Hub"
(id 49) inside the shelf "Projecten" (id 74).

**Why:** The owner wanted all project documentation in one shelf: *"move everything to a
shelf for projects and put the book of this project there"*.

**Consequences:** BookStack is only reachable on the Docker host at `http://localhost:6875`.
The API token is in the host `.env` as `BOOKSTACK_TOKEN`.

---

## D25 — Sample China trip generated by a script

**Decision:** `scripts/sample-china-trip.mjs` creates the trip
`vives-china-2027-itinerary` with 23 moments, 47 generated SVG→JPEG illustrations, a cover,
intro, info and coordinates. It is idempotent (skips events whose title already exists) and
has a `DRY=1` preview mode.

**Why:** The owner asked for a sample trip from the PDF itinerary with locations, times,
photos and descriptions. Generated illustrations avoid copyright issues and keep the repo
free of large binaries.

**Consequences:** The script is the practical source of truth for the sample trip content.
The PDF itself is not in the repository.

---

## D26 — GitHub repository hygiene

**Decision:** Public-ready repo with README, MIT LICENSE, `.gitignore`, `.gitattributes`
(LF), and a CI workflow. Copilot was removed from contributors by rewriting the commit
messages; commits must not include a Copilot co-author trailer.

**Why:** The owner asked to *"make this a good github repo and commit"* and then *"remove
copilot from contributors"*.

**Consequences:** Do not add the Copilot trailer. Do not commit `.env`, `storage/`,
`screenshots/`, `.agents/` or `skills-lock.json`.

---

## D27 — Deployment on the owner's Docker server

**Decision:** All builds and deployments happen on `bananafin@192.168.0.115` in
`~/travel-hub`. The source is packaged as a tarball, copied with `scp`, extracted, and the
`app` container is rebuilt.

**Why:** The owner said *"do not use local docker but my docker server"* at the very start.

**Consequences:** Never run Docker locally. Database changes are applied with SQL files piped
into `psql` on the host.

---

## D28 — Handoff documentation in English

**Decision:** `HANDOFF.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` and
`docs/TODO.md` are written in English; the existing `docs/00`–`docs/12` chapters stay in
Dutch.

**Why:** The handoff is for Hermes Agent and future agents, and the owner wrote the migration
request in English. The Dutch chapters are the user-facing documentation and are synced to
BookStack.

**Consequences:** Do not translate the Dutch chapters unless asked.

### 2026-12-28 — Impeccable critique pass (accessibility, contrast, UX)

- Date/time formatters render in `Europe/Brussels` so trip dates do not shift per visitor timezone.
- Introduced AA-compliant light/dark contrast tokens: darker light `ink` ramp and `signal`, `--c-on-signal` for button text, darker category colours and dark text on pastel chips in dark mode, `danger` token for errors; 11px minimum functional microtext; balanced headings and pretty paragraphs.
- Accessible clustered map (count badges, popup lists, keyboard markers, wheel zoom only after focus, places list) with filters applied to map pins/counts and a clear-filters action.
- Added skip link, keyboard-accessible file inputs (sr-only), lightbox focus trap and focus restore, larger tap targets, Escape/focus management in the mobile menu, active navigation state.
- Uploads and traveler changes use `router.refresh()`; destructive actions confirm; photo delete visible on touch; new-moment form keeps a local draft and has a hero shortcut; help split into visitor/editor sections.
- Trip/person metadata and Open Graph, branded 404, revised homepage/login copy, print header country/city split, hidden zero entry counts, responsive grids, footer spacing, locale-aware distances.
- EN toggle is an interface-language switch; account-request API errors now follow the selected locale. Trip content stays in the author's language.
- The example trip retains its March 2027 dates and generated illustrations; the stray "DIT IS EEN VOORBEELD" line was removed from its live info field.
- Verified on dev and prod: lint, typecheck, 22 tests, build; Impeccable detector 0 findings on all 7 public pages.
