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

### 2026-12-27 — Reizen definitief verwijderen (Hub Owner)
- `DELETE /api/trips/[id]?permanent=1` verwijdert een reis definitief, uitsluitend voor de Hub Owner (andere gebruikers krijgen 403). Zonder `permanent` archiveert dezelfde route zoals voorheen.
- Afhankelijke rijen (momenten, media, leden, reizigers, uitnodigingen, dagen, locaties) verdwijnen via `onDelete: Cascade`; mediabestanden (origineel, thumb, web, cover) worden van de media-volume verwijderd. Actie wordt gelogd als `trip.delete` met detail.
- In de reisinstellingen staat voor de Hub Owner een «Gevarenzone» met slug-bevestiging.
- Getest op de dev-omgeving (poort 3200): kleine voorbeeldreis aangemaakt, door een gewone gebruiker 403, door de Hub Owner definitief verwijderd (DB-rijen en 4 mediabestanden weg, auditlog aanwezig); daarna is dev opnieuw naar de productiekopie gereset.

### 2026-12-27 — Accountbeheer voor gebruikers
- Nieuwe API's `PATCH /api/me` (eigen naam en e-mail wijzigen, uniek e-mailadres afgedwongen met 409) en `POST /api/me/password` (wachtwoord wijzigen met controle van het huidige wachtwoord en minimum 10 tekens).
- `/account` is omgebouwd naar een vertaalde clientweergave (`AccountView`) met profielformulier, wachtwoordformulier (met bevestiging) en de bestaande profielfoto-uploader. Auditacties `user.profile.update` en `user.password.change`.
- Validatieschema's `profileUpdateSchema` en `passwordChangeSchema` toegevoegd met unittests.
- Getest op dev: 200 op eigen gegevens, 409 bij bezet e-mailadres, 400 bij fout huidig of te kort nieuw wachtwoord, login met oud wachtwoord faalt, login met nieuw e-mailadres/wachtwoord slaagt; daarna dev gereset naar productiekopie.

### 2026-12-27 — Profielfoto's van gekoppelde accounts bij personen
- Nieuwe component `PersonAvatar`: toont de profielfoto van het gekoppelde account (`/api/users/[id]/avatar/file`) en niets wanneer er geen account gekoppeld is of het account geen foto heeft.
- Toegepast op `/people`, `/people/[slug]`, de reizigerslijst (`TravelersPanel`) en de reizigers bij momenten (`TripTimeline`); de bijbehorende queries (travels-pagina en travelers-API's) selecteren nu `user.avatarKey`/`user.id`. De oude person-avatarroute en `Person.avatarKey` blijven ongebruikt bestaan voor compatibiliteit.
- Getest op dev: Joe Boone (gekoppeld account met foto) toont zijn foto op `/people`, zijn profielpagina en de reispagina; de vier andere personen (niet gekoppeld of zonder foto) tonen geen afbeelding.

### 2026-12-27 — Stabiliteit, UX en beheer (ronde 2)
- **Rate limiting** (`src/lib/rate-limit.ts`): login (10/10 min per e-mail), registratie (10/10 min per IP), wachtwoord wijzigen (10/15 min per gebruiker) en uploads (100/10 min per gebruiker); geeft 429.
- **Uploadvalidatie op bestandsinhoud** (`sniffMime`/`isImageBuffer` in `media.ts`): bestandstype wordt uit de bytes bepaald; cover/avatar weigeren niet-afbeeldingen.
- **Sessie-invalidatie**: `User.sessionVersion` (migratie `20261227120000_account_session_version`); wachtwoord wijzigen verhoogt de versie waardoor alle bestaande sessies ongeldig worden.
- **Back-ups**: `scripts/backup.sh` (DB + media, 14 dagen retentie), dagelijkse cron op de host; herstel getest op een scratch-database (6 trips, 6 users, 43 events, 149 media) en de media-tar bevat 472 bestanden.
- **Media-opruiming**: `scripts/cleanup-media.sh` (dry-run standaard; vond 21 niet-gerefereerde bestanden).
- **ESLint** (`eslint.config.mjs`, `npm run lint` in CI) en een ongebruikte import opgeruimd.
- **Publieke UX**: zoeken en filteren in momenten (tekst, categorie, reiziger), reisstatistieken (dagen, momenten, media, landen, steden, route in km), print/PDF-weergave `/travels/[slug]/print`, GPX-download `/api/trips/[id]/gpx`, momenten van een persoon op het profiel en klikbare reizigersnamen.
- **Auditlog**: zoeken op actie, entiteit of gebruiker.
- **Deploy**: `scripts/deploy.sh prod|dev`; migratie toegepast op dev en prod; alle wijzigingen gedeployed naar productie.

### 2026-12-27 — Discord-notificaties en accountaanvragen
- **Notificaties** (`src/lib/notifications.ts`): Discord-webhook met embeds en klikbare links (`NEXTAUTH_URL` + pad). Meldingen bij: nieuwe reis, nieuw account, moment/media/verslag ter goedkeuring, accountaanvraag en definitieve reisverwijdering.
- **Webhookbeheer**: in Beheer → Site kan de Hub Owner de webhook-URL instellen, verwijderen of een testmelding sturen (`GET/PATCH/POST /api/admin/notifications`). De URL wordt in de `Setting`-rij `notifications` bewaard en nooit teruggegeven aan de client of publieke API; docs/code bevatten geen URL of token.
- **Accountaanvragen**: publieke pagina `/request-account` (naam, e-mail, argumentatie) met honeypot, zod-validatie en rate limit (5/uur per IP) → `POST /api/account-request`; opgeslagen in nieuw model `AccountRequest` (migratie `20261227180000_account_requests`) en beheerbaar op `/admin/requests` (status PENDING/HANDLED/REJECTED). Link vanaf de loginpagina.
- Getest op dev (webhook ingesteld, testmelding, Melding bij aanvraag/reis/moment, 429 bij te veel aanvragen) en gedocumenteerd; daarna op productie uitgerold en de webhook-URL rechtstreeks in de productie-database ingesteld (niet in Git).

### 2026-12-27 — Beveiligingsaudit en hardening
- **Zichtbaarheidslekken gedicht**: mediabestanden van niet-publieke reizen (ook met status `PUBLISHED`), covers van privéreizen, avatars van niet-publieke personen en concept-events/media/verslagen zijn niet langer anoniem op te vragen via de API (404 of gefilterd); publieke lijst-API's filteren op `PUBLISHED` tenzij de gebruiker mag bewerken.
- **Personen-API's**: `userId`/`avatarKey` niet meer publiek in `/api/people`; privéreizen niet meer zichtbaar via `/api/people/[id]`.
- **Rolverhoging beperkt**: alleen Hub Admin/Hub Owner of bestaande reiseigenaar kan `TRIP_OWNER` toekennen/verwijderen; laatste reiseigenaar kan niet verwijderd worden. Zelfde regel voor uitnodigingen met rol `TRIP_OWNER`.
- **Sessies/intrekken**: admin-wachtwoordreset verhoogt nu ook `sessionVersion`; login heeft extra rate limit per IP; accountaanvraag extra limiet per e-mail.
- **Uploads**: max 20 bestanden en 500 MB per upload; mediabestanden worden bij verwijdering ook van de volume verwijderd.
- **Foutmeldingen**: Prisma-fouten worden niet meer naar de client gelekt.
- **Headers**: beperkende CSP toegevoegd naast de bestaande beveiligingsheaders.
- Getest op dev met gerichte curl-scenario's; daarna gedeployed naar productie.

### 2026-12-28 — Impeccable-critique: toegankelijkheid, contrast en UX-afwerking
- **Tijdzone**: alle datum/tijd-formatters (`formatDate`, `formatTime`, `formatMonthYear` in `src/lib/i18n.ts`) renderen vast in `Europe/Brussels`, zodat momenten en reisdata niet verschuiven voor bezoekers in een andere tijdzone.
- **Contrast en thema**: lichtpalet `ink-400/500/600` en `signal` donkerder gemaakt (AA ≥ 4.5:1), nieuwe `--c-on-signal`-token zodat primaire knoppen in donker thema donkere tekst op helder teal krijgen, categoriekleuren in licht thema donkerder en chips in donker thema met donkere tekst. Nieuwe `danger`-kleuren voor foutmeldingen; foutmeldingen gebruiken niet langer de successkleur en hebben `aria-invalid`/`aria-describedby` waar relevant. Placeholderkleur en 10px-labels naar 11px; `text-wrap: balance/pretty` op koppen en alinea's.
- **Kaart**: markers worden gegroepeerd per locatie (van 23 pins naar 11 clusters met teller), popups tonen alle momenten van een cluster, markers zijn toetsenbordfocusbaar, wielzoom werkt pas na focus en er is een "Lijst van plekken" onder de kaart. Filters werken nu ook op de kaart en tellers; lege filterstaat heeft "Filters wissen".
- **Toegankelijkheid**: skip-link, zichtbare focusringen, toetsenbordtoegankelijke uploadvelden (`sr-only` i.p.v. `display:none`), lightbox met focus-trap en focusherstel, bruikbare alternatieve teksten, grotere tapdoelen, Escape/focusafhandeling in het mobiele menu en actieve navigatiestatus (`aria-current`).
- **Publiceren/beheren**: uploads en reizigerswijzigingen gebruiken `router.refresh()` i.p.v. volledige pagina-reload; verwijderacties vragen bevestiging; fotoverwijderknop is altijd zichtbaar op touch; nieuw-momentformulier bewaart tekstvelden als lokaal concept en heeft een "Nieuw moment"-snelkoppeling in de hero; help is gesplitst in bezoekers- en redacteurgedeelte.
- **Delen en navigatie**: metadata/Open Graph voor reis- en persoonspagina's, eigen 404-pagina, homepage-copy en CTA naar `/request-account`, consistente logintekst, printheader met gescheiden landen/steden, verborgen "0 verslagen", responsive grids zonder lege kolommen, footerruimte en gelokaliseerde afstandnotatie.
- **Taal**: NL/EN-taalknop is expliciet interfacegericht (reisinhoud blijft in de taal van de auteur); foutmeldingen van `/api/account-request` volgen nu de gekozen interfacetaal.
- **Demo-inhoud**: de losse regel "DIT IS EEN VOORBEELD" is uit de live reisinfo verwijderd; de voorbeeldreis behoudt bewust de datum maart 2027 en de gegenereerde illustraties.
- Getest op dev en productie: lint, typecheck, 22 unittests en build groen; Impeccable-detector 0 bevindingen op de 7 publieke pagina's; mobiel geen horizontale overflow; donker contrast > 7:1 voor knoppen/chips.
