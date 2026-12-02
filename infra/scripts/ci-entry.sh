#!/usr/bin/env bash
# Forced command of the CI deploy key (authorized_keys `command=`): the only thing the key may run is `deploy <tag>`.
set -euo pipefail
read -r action tag extra <<< "${SSH_ORIGINAL_COMMAND:-}"
if [ "${action:-}" != deploy ] || [ -z "${tag:-}" ] || [ -n "${extra:-}" ]; then
  echo "forbidden command" >&2
  exit 126
fi
exec "$(dirname "$0")/deploy.sh" "$tag"
