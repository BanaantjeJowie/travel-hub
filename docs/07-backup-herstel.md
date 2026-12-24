# Back-up en herstel

## Database

```bash
docker compose exec -T db pg_dump -U travelhub travelhub > backup-db-$(date +%F).sql
```

Herstellen:

```bash
docker compose exec -T db psql -U travelhub travelhub < backup-db-YYYY-MM-DD.sql
```

## Media

```bash
docker run --rm -v travel-hub_travelhub_media:/data -v $(pwd):/backup alpine \
  tar czf /backup/backup-media-$(date +%F).tar.gz -C /data .
```

Herstellen:

```bash
docker run --rm -v travel-hub_travelhub_media:/data -v $(pwd):/backup alpine \
  tar xzf /backup/backup-media-YYYY-MM-DD.tar.gz -C /data
```

## Retentie

Bewaar dagelijkse back-ups 7 dagen, wekelijkse 4 weken en maandelijkse 6 maanden. Bewaar een tweede kopie op een andere machine/NAS.
