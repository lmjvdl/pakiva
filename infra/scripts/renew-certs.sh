#!/usr/bin/env bash
# Renews certificates that are close to expiry and reloads nginx. Meant for a daily cron job.
set -euo pipefail
cd "$(dirname "$0")/.."
docker run --rm -v "$PWD/nginx/certs:/etc/letsencrypt" -v "$PWD/nginx/acme:/var/www/certbot" \
  certbot/certbot renew --webroot -w /var/www/certbot --quiet
docker compose exec -T nginx nginx -s reload
