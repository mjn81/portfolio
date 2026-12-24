#!/bin/sh
# Entry point for GitHub Actions. The deploy key in ~deploy/.ssh/authorized_keys is pinned to this script
# (command="/opt/portfolio/deploy/update.sh"), so that key can do nothing else. Takes the commit from
# SSH_ORIGINAL_COMMAND ("deploy <sha>"), builds it on the server and switches over.
set -eu
SHA="$(echo "${SSH_ORIGINAL_COMMAND:-${1:-}}" | sed -n 's/^deploy \([0-9a-f]\{40\}\)$/\1/p')"
[ -n "$SHA" ] || { echo "usage: deploy <40-char commit sha>"; exit 2; }
exec 9>/opt/portfolio/.deploy.lock; flock -n 9 || { echo "Another deploy is running."; exit 3; }

SRC=/opt/portfolio/src
[ -d "$SRC/.git" ] || git clone -q https://github.com/mjn81/portfolio.git "$SRC"
git -C "$SRC" fetch -q origin main
git -C "$SRC" merge-base --is-ancestor "$SHA" origin/main || { echo "$SHA is not on main."; exit 4; }
git -C "$SRC" -c advice.detachedHead=false checkout -q --force "$SHA"

cp "$SRC/deploy/docker-compose.yml" /opt/portfolio/compose.yml
cp "$SRC/deploy/deploy.sh" "$SRC/deploy/update.sh" "$SRC/deploy/backup.sh" /opt/portfolio/deploy/
chmod +x /opt/portfolio/deploy/*.sh

cd /opt/portfolio
# The database must be up for the build (it pre-renders pages from the CMS).
IMAGE=placeholder docker compose -f compose.yml --env-file .env up -d --wait db
TAG="portfolio-web:$(echo "$SHA" | cut -c1-12)"
DOCKER_BUILDKIT=1 docker build --network host --secret id=buildenv,src=/opt/portfolio/.env.build -t "$TAG" "$SRC"
/opt/portfolio/deploy/deploy.sh "$TAG"
