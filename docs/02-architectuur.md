# Architectuur

## Componenten

- **Webapplicatie**: Next.js 15 App Router (publieke site + `/admin` beheeromgeving + API-routes).
- **Database**: PostgreSQL 16 in een interne Docker-container.
- **Media-opslag**: persistent Docker-volume (`travelhub_media`), gemount op `/app/storage`.
- **Beeldverwerking**: Sharp genereert `thumbs/` (480px) en `web/` (1920px) WebP-varianten; originelen blijven bewaard. Covers worden naar 2400×1350 WebP geschaald.
- **EXIF**: `exifr` leest opnamedatum en GPS uit JPEG/HEIC.
- **Kaart**: Leaflet + Esri World Street Map tiles (keyless), client-side gerenderd. Geocoding via OpenStreetMap Nominatim.
- **Thema**: licht/donker via `.dark`-class op `<html>`, kleuren als CSS-variabelen in `globals.css`.

## Datamodel (Prisma)

- `User` — globale accounts (email, wachtwoordhash, `globalRole`).
- `Person` — publieke profielen, optioneel gekoppeld aan `User`.
- `Trip` — reis met slug, datums, landen/steden, `intro`, `info`, `coverKey`, `isPublic`, `requireApproval`.
- `TripMember` — koppelt `User` of `Person` aan een `Trip` met `TripRole`.
- `Invitation` — invite-only registratie, optioneel reisgebonden.
- `TimelineEvent` — moment op de reistijdlijn (titel, tekst, datum, `locationName`, status, `sortOrder`, auteur) met gekoppelde media.
- `Media` — foto/video metadata, opslagsleutels, EXIF, publicatiestatus, optioneel gekoppeld aan een `TimelineEvent`.
- `TripDay` / `Activity` — reisprogramma per dag (legacy, blijft beschikbaar).
- `Location` / `TripLocation` — herbruikbare locaties en reisgebonden koppeling.
- `JournalEntry` — reisverslagen (legacy, blijft beschikbaar).
- `Revision` — voorgestelde wijzigingen op gepubliceerde inhoud.
- `AuditLog` — beheeracties.

## Autorisatie

Alle controles staan in `src/lib/rbac.ts`:

- `getSessionUser()` — haalt de actieve gebruiker uit de sessie.
- `canManageTrip()` — Hub Admin of `TRIP_OWNER`/`TRIP_ADMIN`.
- `canPublishToTrip()` — Hub Admin of `TRIP_OWNER`/`TRIP_ADMIN`/`PUBLISHER`.
- `canViewTrip()` — publieke reis of lid van de reis.

Iedere API-route roept deze functies aan vóór de database-operatie.

## Mediaflow

1. Upload via `POST /api/trips/[id]/media` (multipart) of chunked upload, of direct per moment via `POST /api/events/[id]/media`.
2. Validatie van MIME-type en grootte (max 200 MB).
3. Origineel opslaan onder `photos/` of `videos/`.
4. Sharp genereert thumbnail en web-variant.
5. EXIF-datum en GPS worden opgeslagen.
6. Media start als `DRAFT` (of `PUBLISHED` als de reis geen goedkeuring vereist).
7. Bestanden worden geserveerd via `/api/media/[id]/file?v=thumb|web|original` met toegangscontrole.

## Coverflow

- `POST /api/trips/[id]/cover` uploadt een cover (multipart), schaalt naar 2400×1350 WebP en slaat de sleutel op in `Trip.coverKey`.
- `DELETE /api/trips/[id]/cover` verwijdert de cover.
- `GET /api/trips/[id]/cover/file` serveert de cover (met cache-headers).

## Tijdlijn-API's

- `GET/POST /api/trips/[id]/events` — momenten ophalen/toevoegen.
- `GET/PATCH/DELETE /api/events/[id]` — moment bewerken/verwijderen.
- `POST /api/events/[id]/media` — media aan een moment koppelen.
- `POST /api/events/[id]/submit` — moment indienen ter goedkeuring.
- `POST /api/events/[id]/review` — moment goedkeuren/afwijzen (goedkeuren publiceert ook de media van het moment).
