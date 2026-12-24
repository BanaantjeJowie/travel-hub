# Netwerk en Cloudflare

## LAN

- Host: `192.168.0.115`
- Webapp: `http://192.168.0.115:3100`
- PostgreSQL: alleen intern Docker-netwerk `travel-hub_internal`, niet gepubliceerd op de host.

## Cloudflare Tunnel

Er is geen nieuwe tunnel aangemaakt en geen bestaande DNS/tunnelconfiguratie gewijzigd.

Om de app extern bereikbaar te maken, koppel je in de bestaande Cloudflare Tunnel een hostname aan:

- **Origin**: `http://192.168.0.115:3100`
- **Poort**: `3100`

Zorg dat `NEXTAUTH_URL` in `.env` overeenkomt met de gekozen publieke hostname (bijv. `https://travelhub.example.com`) en herstart de app-container.

## Poorten op de host

| Poort | Service |
|---|---|
| 3100 | Travel Hub webapp |
| 5432 | PostgreSQL (niet gepubliceerd) |
