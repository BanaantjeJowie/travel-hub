# Beveiliging

- Alle beschermde acties controleren server-side via `src/lib/rbac.ts`; fouten uit Prisma worden niet naar de client gelekt (`handleError` geeft een generieke melding).
- Publieke content is strikt gescheiden van concepten: events, media, journal-entries en personen geven alleen `PUBLISHED`/publieke data zonder sessie; details van niet-gepubliceerde items geven 404.
- Omslagen van privéreizen, mediabestanden van niet-publieke reizen en avatars van niet-publieke profielen zijn niet anoniem bereikbaar; cache is `private, no-store` waar nodig.
- Uploads: MIME-type uit bestandsinhoud (magic bytes), grootte max 200 MB per bestand, max 20 bestanden / 500 MB per upload, rate limit 100 uploads per 10 min per gebruiker.
- Rate limiting: login 10/10 min per e-mail en 30/10 min per IP, registratie 10/10 min per IP, wachtwoord wijzigen 10/15 min per gebruiker, accountaanvraag 5/uur per IP en 3/uur per e-mail.
- Wachtwoorden worden gehasht met bcrypt (cost 12); wachtwoord wijzigen verhoogt `User.sessionVersion` waardoor bestaande sessies vervallen. Admin-wachtwoordresets doen hetzelfde.
- Rolwijzigingen: alleen Hub Admin/Hub Owner of bestaande reiseigenaar kan de rol `TRIP_OWNER` toekennen of een reiseigenaar verwijderen; een reis houdt altijd minstens één reiseigenaar.
- Secrets staan in `.env` of server-side in de database (Discord-webhook in `Setting`-rij `notifications`) en niet in Git; de webhook-URL wordt nooit aan clients of publieke API's teruggegeven.
- PostgreSQL is niet publiek gepubliceerd; alleen poort 3100 van de webapp is op het LAN beschikbaar en de app is via Cloudflare Tunnel bereikbaar.
- Belangrijke acties worden gelogd in `AuditLog`.
- Beveiligingsheaders: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` en een beperkende `Content-Security-Policy` (`frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'`).
- Invite-only registratie: zonder geldige uitnodiging kan geen account worden aangemaakt.

## Geteste scenario's

- Anonieme gebruiker krijgt 401/403 op beheer-API's.
- Gewone gebruiker kan geen reizen aanmaken, wijzigen of media uploaden.
- Niet-gepubliceerde media, concept-events en privéreis-omslagen geven 404 voor anonieme bezoekers; gepubliceerde media/cover van publieke reizen geven 200.
- Concept-eventdetail op een publieke reis is 404 voor anoniem, 200 voor de eigenaar.
- Publieke personen-API bevat geen account-ID's; privétrip-titels lekken niet via de personen-API.
- Nep-afbeeldingen worden op bestandsinhoud geweigerd; 6e accountaanvraag vanaf hetzelfde IP geeft 429.
