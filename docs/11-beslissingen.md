# Beslissingen en changelog

## Technische beslissingen

- **Auth.js v5** met Credentials-provider en JWT-sessies; geen externe identity provider nodig voor invite-only accounts.
- **Prisma 7** met `@prisma/adapter-pg` (Prisma 7 vereist een driver adapter).
- **Media op volume** in plaats van database-blobs; varianten worden apart gegenereerd met Sharp.
- **Leaflet + OpenStreetMap** zonder API-key.
- **Geen Redis/Nginx** toegevoegd: niet nodig voor huidige schaal; Cloudflare Tunnel verzorgt externe toegang.
- **Revisies** als aparte tabel zonder FK naar media/journal, omdat één revisietabel meerdere entiteitstypes bedient.
- **Eén tijdlijn per reis** in plaats van aparte tabbladen voor foto's, verslag en locaties — Polarsteps-model.
- **Cover als aparte WebP** (2400×1350) op `Trip.coverKey`, geserveerd via eigen route.
- **Thema via CSS-variabelen** en `.dark`-class; Tailwind-kleuren mappen op `rgb(var(--c-*) / <alpha-value>)`.

## Changelog

### 2026-12-23 — Eerste release
- Projectfundament, Prisma-schema, Docker Compose.
- Accounts, invite-only registratie, globale en reisgebonden rollen.
- Reizen, dagen, activiteiten, locaties, personen.
- Media-upload (multipart + hervatbaar chunked), Sharp-varianten, EXIF/GPS.
- Reisverslagen, goedkeuringsworkflow, revisies.
- Publieke site: home, reizen, detail, tijdlijn, galerij, kaart, verslagen, personen.
- Beheeromgeving: dashboard, reizen, beoordelen, personen, locaties, gebruikers, uitnodigingen, auditlog.
- Beveiligingstests en workflowtests uitgevoerd.

### 2026-12-23 — Polarsteps-pivot: één tijdlijn per reis
- `TimelineEvent`-model en `Media.eventId`; `Trip.intro` en `Trip.info`.
- Nieuwe API's voor momenten, media per moment, indienen en beoordelen.
- Reispagina herschreven naar één tijdlijn met inleiding en info; aparte tabbladen verwijderd.
- `Lightbox` voor fullscreen foto's; `TripTimeline` als bewerkbare tijdlijn voor publishers.
- Beheerpagina reis vereenvoudigd tot reisgegevens + leden.

### 2026-12-23 — Voorbeeldreis
- `scripts/demo-trip.mjs` genereert voorbeeldafbeeldingen (SVG→JPEG via Sharp).
- Publieke reis `demo-alpen` met zes momenten en veertien afbeeldingen.

### 2026-12-23 — Coverafbeelding
- Cover-upload/verwijderen en cover-route; cover op home, reizenoverzicht, hero en beheer.

### 2026-12-23 — Dark mode en styling-overhaul
- CSS-variabelen voor kleuren, `darkMode: "class"`, `ThemeToggle` met localStorage en systeemvoorkeur.
- Nieuwe typografie (Fraunces / Nunito Sans / JetBrains Mono), ronde kaarten, pill-knoppen, tijdlijn met lijn en punten.
- Alle pagina's en componenten opnieuw gestyled; mobiele horizontale overflow opgelost.

### 2026-12-23 — Impeccable polish
- Eyebrow-labels verwijderd, emoji-logo vervangen door `LogoMark`-SVG, dubbele elevatie en dubbele koppen opgeschoond.
- `measure align` gaf 0 bevindingen op home en reispagina.

### 2026-12-23 — Nieuw kleurenpalet
- Licht: koel slate-papier, wit oppervlak, teal signaal, amber accent.
- Donker: diep navy, donkerblauw oppervlak, helder teal signaal, amber accent.

### 2026-12-27 — Onderhoudsronde (secrets, dode code, migraties, tests, docs)
- Standaardwachtwoorden verwijderd uit `.env.example`, `prisma/seed.ts` en alle scripts; scripts lezen nu `SEED_OWNER_PASSWORD`, `TEST_OWNER_PASSWORD` of `OWNER_PASSWORD` uit de omgeving. `seed-owner.sql` gebruikt `pgcrypto` met een psql-variabele in plaats van een vaste hash.
- Ongebruikte code verwijderd: `media-grid.tsx`, `resumable-uploader.tsx`, `rate-limit.ts`, `/api/upload/chunk`, `/api/upload/complete`.
- Prisma-migratiebaseline toegevoegd (`prisma/migrations/00000000000000_init`) en migratiewerkwijze gedocumenteerd.
- Eerste unittests toegevoegd in `tests/` met `npm test`; CI draait ze mee.
- CI en Docker-build proberen de build één keer opnieuw bij de bekende Google Fonts-flake.
- Documentatie geactualiseerd (o.a. Cloudflare-tunnel en `NEXTAUTH_URL`) en opnieuw naar BookStack gesynchroniseerd, inclusief de Engelse handoff-documenten.
- Admin-UI vertaald naar Nederlands/Engels (pagina's, dashboard, beoordelingswachtrij, reisinstellingen, gebruikers, personen, uitnodigingen, locaties en formulieren) met `useLocale()` en nieuwe `adm.*`-sleutels in `src/lib/i18n.ts`.

### 2026-12-27 — Deployment en ontwikkelomgeving
- Onderhoudsronde gedeployed naar `~/travel-hub` op de Docker host; containers herbouwd en healthy, `/api/health` geeft 200 op LAN en publieke hostname.
- `NEXTAUTH_URL` op productie gezet naar `https://travelhub.banaantjejowie.com`; Prisma-migratiebaseline geregistreerd (`prisma migrate resolve --applied 00000000000000_init`, status: schema up to date).
- Ontwikkelomgeving toegevoegd: `docker-compose.dev.yml` (project `travelhub-dev`, poort 3200, eigen volumes) in `~/travel-hub-dev`, gevuld als kopie van productie met `scripts/dev-copy-prod.sh` (database + media). Enkel LAN, niet via Cloudflare.
- Smoke-tests draaien tegen dev via `BASE`, `TEST_OWNER_PASSWORD` en `COMPOSE`; dev daarna opnieuw gereset naar de productiekopie.
