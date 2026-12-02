#!/bin/bash
# Prints a fresh link that pairs a device (an iPad) with the RicoBot running in this codespace.
# Runs when the codespace's editor opens; run it again in the Terminal for a new link: bash deploy/codespace/welcome.sh
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/start.sh" > /dev/null
public="$(cat "${RICOBOT_RUN_DIR:-/tmp/ricobot}/public-url")"
pairing="$(OMB_CLI_PREFIX=openmausbot node "${RICOBOT_APP_DIR:-/app}/dist-server/openmausbot.js" pair --label "${1:-iPad}" --public-url "$public" --ttl 1h 2>&1)"
code="$(grep -o 'code=[A-Za-z0-9-]*' <<<"$pairing" | head -1 | cut -d= -f2 || true)"
if [ -z "$code" ]; then
  printf '%s\n' "$pairing" >&2
  exit 1
fi

cat <<EOF

  RicoBot is running.

  Open this link on your iPad (it works for 1 hour):

    $public/pair#code=$code

  Then, in Safari: Share > Add to Home Screen.
  Need a new link later? In this Terminal type:  bash deploy/codespace/welcome.sh

EOF
