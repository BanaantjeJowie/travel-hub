# Troubleshooting

## App start niet

```bash
docker compose logs app --tail 100
docker compose ps
```

Controleer of `db` healthy is en of `.env` alle verplichte variabelen bevat.

## Database niet bereikbaar

```bash
docker compose exec db pg_isready -U travelhub -d travelhub
```

## Media niet zichtbaar

Controleer of het volume gemount is:

```bash
docker compose exec app ls -la /app/storage
```

## Login werkt niet

Controleer `NEXTAUTH_URL` en `AUTH_SECRET`. Bij gebruik achter Cloudflare Tunnel moet `NEXTAUTH_URL` de publieke hostname zijn.

## 502 via Cloudflare

Controleer of de tunnel-origin `http://192.168.0.115:3100` bereikbaar is vanaf de host waar cloudflared draait.
