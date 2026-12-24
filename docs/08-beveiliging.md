# Beveiliging

- Alle beschermde acties controleren server-side via `src/lib/rbac.ts`.
- Niet-gepubliceerde media zijn alleen bereikbaar voor geautoriseerde gebruikers (`/api/media/[id]/file`).
- Uploads worden gevalideerd op MIME-type en grootte (max 200 MB).
- Wachtwoorden worden gehasht met bcrypt (cost 12).
- Secrets staan in `.env` en niet in Git.
- PostgreSQL is niet publiek gepubliceerd; alleen poort 3100 van de webapp is op het LAN beschikbaar.
- Belangrijke acties worden gelogd in `AuditLog`.
- Beveiligingsheaders: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- Invite-only registratie: zonder geldige uitnodiging kan geen account worden aangemaakt.

## Geteste scenario's

- Anonieme gebruiker krijgt 401/403 op beheer-API's.
- Gewone gebruiker kan geen reizen aanmaken, wijzigen of media uploaden.
- Niet-gepubliceerde media geeft 404 voor anonieme bezoekers.
- Gepubliceerde media geeft 200 na goedkeuring.
