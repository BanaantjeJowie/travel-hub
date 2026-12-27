# Back-up en herstel

## Automatische back-up

Op de Docker host staat een dagelijkse cron-taak (03:30) die `~/travel-hub/scripts/backup.sh`
uitvoert. Het script:

1. dumpt de PostgreSQL-database (`pg_dump --no-owner`) naar
   `~/backups/travelhub-db-YYYYMMDD-HHMMSS.sql.gz`;
2. archiveert de media-volume `travel-hub_travelhub_media` naar
   `~/backups/travelhub-media-YYYYMMDD-HHMMSS.tar.gz`;
3. bewaart de laatste 14 dagen (`KEEP_DAYS`, standaard 14) en schrijft naar
   `~/backups/backup.log`.

Handmatig uitvoeren: `cd ~/travel-hub && bash scripts/backup.sh`.

## Herstellen

Database (getest op een scratch-database):

```bash
zcat ~/backups/travelhub-db-YYYYMMDD-HHMMSS.sql.gz \
  | docker compose exec -T db psql -U travelhub -d travelhub
```

Media-volume:

```bash
docker run --rm -v travel-hub_travelhub_media:/to -v ~/backups:/from:ro alpine \
  sh -c 'cd /to && tar xzf /from/travelhub-media-YYYYMMDD-HHMMSS.tar.gz'
```

## Beheer

- `scripts/cleanup-media.sh` toont mediabestanden zonder databaseverwijzing (dry-run;
  `--delete` verwijdert ze).
- Bewaar daarnaast een tweede kopie op een andere machine/NAS (nog niet ingericht).
