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
