#!/bin/sh
# Nightly backup (cron as deploy): database dump + media, kept 14 days in /opt/backups/portfolio.
set -eu
D=/opt/backups/portfolio; mkdir -p "$D"; T="$(date +%Y%m%d-%H%M)"
docker exec portfolio-db pg_dump -U portfolio -d portfolio -Fc > "$D/db-$T.dump"
docker run --rm -v portfolio_media:/m:ro -v "$D":/b alpine tar czf "/b/media-$T.tgz" -C /m .
find "$D" -type f -mtime +14 -delete
