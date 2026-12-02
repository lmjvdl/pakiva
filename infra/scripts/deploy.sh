#!/usr/bin/env bash
# Usage: deploy.sh <image-tag>      stdin: line 1 = registry user, line 2 = registry token
# Pulls the prebuilt images, backs up, restarts the stack and rolls back automatically if the smoke test fails.
set -euo pipefail
cd "$(dirname "$0")/.."

exec 9>/tmp/homeplus-deploy.lock
flock -n 9 || { echo "another deploy is running" >&2; exit 1; }

tag=${1:?image tag required}
[[ $tag =~ ^[A-Za-z0-9._-]{1,128}$ ]] || { echo "invalid tag" >&2; exit 2; }
IFS= read -r registry_user
IFS= read -r registry_token

env_value() { grep -E "^$1=" .env | head -1 | cut -d= -f2-; }
IMAGE_REPO=$(env_value IMAGE_REPO || true)
[ -n "$IMAGE_REPO" ] || { echo "IMAGE_REPO missing in infra/.env" >&2; exit 1; }
domain=$(env_value NEXT_PUBLIC_SITE_URL | sed -E 's#^https?://##; s#/.*$##')
previous=$(env_value IMAGE_TAG || true); previous=${previous:-local}
export IMAGE_REPO

echo "== deploy $tag (previous: $previous)"
printf '%s' "$registry_token" | docker login "${IMAGE_REPO%%/*}" -u "$registry_user" --password-stdin >/dev/null
trap 'docker logout "${IMAGE_REPO%%/*}" >/dev/null 2>&1 || true' EXIT

export IMAGE_TAG=$tag
docker compose pull backend frontend

echo "== pre-deploy backup"
./scripts/backup.sh

wait_healthy() {
  for _ in $(seq 1 36); do
    [ "$(docker inspect -f '{{.State.Health.Status}}' "$(docker compose ps -q backend)" 2>/dev/null)" = healthy ] && return 0
    sleep 5
  done
  return 1
}

smoke() {
  for _ in $(seq 1 20); do
    if curl -fsSk --resolve "$domain:443:127.0.0.1" "https://$domain/api/health/" -o /dev/null \
      && curl -fsSk --resolve "$domain:443:127.0.0.1" "https://$domain/" -o /dev/null; then
      return 0
    fi
    sleep 3
  done
  return 1
}

rollback() {
  echo "!! deploy failed, rolling back to $previous" >&2
  export IMAGE_TAG=$previous
  docker compose up -d --no-build --remove-orphans
  exit 1
}

echo "== start backend (runs migrations)"
docker compose up -d --no-build backend
wait_healthy || rollback
echo "== start remaining services"
docker compose up -d --no-build --remove-orphans
smoke || rollback

if grep -qE '^IMAGE_TAG=' .env; then sed -i "s|^IMAGE_TAG=.*|IMAGE_TAG=$tag|" .env; else echo "IMAGE_TAG=$tag" >> .env; fi
docker image prune -f >/dev/null
docker image prune -af --filter "until=336h" >/dev/null
echo "== deployed $tag"
