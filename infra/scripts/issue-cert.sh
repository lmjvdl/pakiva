#!/usr/bin/env bash
# Usage: issue-cert.sh <email> <domain> [<domain>...]
# Issues a Let's Encrypt certificate through the nginx ACME webroot (HTTP-01).
set -euo pipefail
cd "$(dirname "$0")/.."
email=$1; shift
args=(); for d in "$@"; do args+=(-d "$d"); done
docker run --rm -v "$PWD/nginx/certs:/etc/letsencrypt" -v "$PWD/nginx/acme:/var/www/certbot" \
  certbot/certbot certonly --webroot -w /var/www/certbot --non-interactive --agree-tos -m "$email" "${args[@]}"
