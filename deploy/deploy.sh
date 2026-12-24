#!/bin/sh
# Switch the site to a newly built image, wait until it is healthy, roll back if it is not.
#   deploy.sh portfolio-web:<commit>      (runs in /opt/portfolio)
set -eu
cd /opt/portfolio
NEW="$1"
OLD="$(sed -n 's/^IMAGE=//p' .image 2>/dev/null || true)"
compose() { docker compose -f compose.yml --env-file .env --env-file .image "$@"; }

echo "IMAGE=$NEW" > .image
compose up -d --remove-orphans
echo "Waiting for $NEW to become healthy..."
i=0; state=starting
while [ $i -lt 60 ]; do
  state="$(docker inspect -f '{{.State.Health.Status}}' portfolio-web 2>/dev/null || echo starting)"
  [ "$state" = healthy ] || [ "$state" = unhealthy ] && break
  i=$((i + 1)); sleep 5
done
if [ "$state" != healthy ]; then
  echo "portfolio-web is $state. Last log lines:"; docker logs --tail 60 portfolio-web || true
  if [ -n "$OLD" ] && [ "$OLD" != "$NEW" ]; then echo "Rolling back to $OLD"; echo "IMAGE=$OLD" > .image; compose up -d; fi
  exit 1
fi
echo "$NEW is live."
# Keep the three newest images as rollback targets.
docker images portfolio-web --format '{{.CreatedAt}}\t{{.Repository}}:{{.Tag}}' | sort -r | tail -n +4 | cut -f2 |
  while read -r img; do [ "$img" = "$NEW" ] || docker rmi "$img" >/dev/null 2>&1 || true; done
