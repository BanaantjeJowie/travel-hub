# Netwerk en Cloudflare

## LAN

- Host: `192.168.0.115`
- Webapp: `http://192.168.0.115:3100`
- PostgreSQL: alleen intern Docker-netwerk `travel-hub_internal`, niet gepubliceerd op de host.

## Cloudflare Tunnel

De Cloudflare Tunnel wordt door de eigenaar zelf beheerd; wijzig hier niets aan zonder zijn
toestemming. De publieke hostname `https://travelhub.banaantjejowie.com` is actief en geeft
`200` op `/api/health`. De tunnel routeert naar `http://192.168.0.115:3100`.

Om de app extern bereikbaar te maken via een andere hostname, koppel je die in de bestaande
Cloudflare Tunnel:

- **Origin**: `http://192.168.0.115:3100`
- **Poort**: `3100`

## NEXTAUTH_URL

`NEXTAUTH_URL` in `~/travel-hub/.env` staat nog op `http://192.168.0.115:3100`, terwijl de
publieke hostname live is. Auth.js gebruikt deze waarde voor callback-URL's; inloggen via de
publieke hostname kan daardoor naar het LAN-adres redirecten.

Zet `NEXTAUTH_URL=https://travelhub.banaantjejowie.com` en herstart de app-container
(`docker compose up -d app`). Dit is een productiewijziging: alleen uitvoeren na toestemming
van de eigenaar.

## Poorten op de host

| Poort | Service |
|---|---|
| 3100 | Travel Hub webapp |
| 5432 | PostgreSQL (niet gepubliceerd) |
