#!/bin/sh
set -e
python manage.py migrate --noinput
python manage.py collectstatic --noinput
if [ -n "$SEED_SUPERUSER_USERNAME" ] && [ "${DJANGO_SEED_ON_START:-false}" = "true" ]; then
  python manage.py seed_superuser
fi
exec "$@"
