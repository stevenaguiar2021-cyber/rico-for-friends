#!/bin/bash
# Starts RicoBot in a GitHub codespace (.devcontainer/devcontainer.json runs this each time the codespace starts):
# the server from the image's /app, listening on a socket, and front.mjs on the port Codespaces forwards.
# Also usable in any container built from the Dockerfile's server stage: set RICOBOT_PUBLIC_URL.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
app="${RICOBOT_APP_DIR:-/app}"
port="${RICOBOT_PORT:-3000}"
run="${RICOBOT_RUN_DIR:-/tmp/ricobot}"
if [ -n "${CODESPACE_NAME:-}" ]; then
  public="https://${CODESPACE_NAME}-${port}.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
else
  public="${RICOBOT_PUBLIC_URL:?set RICOBOT_PUBLIC_URL to the https address people open}"
fi
mkdir -p "$run"
printf '%s\n' "$public" > "$run/public-url"

healthy() { curl -sf "http://127.0.0.1:${OMB_PORT:-8799}/api/health" | grep -q openmausbot; }
front_up() { curl -s -o /dev/null --max-time 2 "http://127.0.0.1:${port}/"; }
# The bracket keeps grep from matching its own command line.
server_running() { grep -lsa '[d]ist-server/server-launcher.js' /proc/[0-9]*/cmdline > /dev/null 2>&1; }

if ! healthy && ! server_running; then
  # Only this codespace mounts its data volume, which outlives a rebuild: a lease the container before the rebuild left
  # names a machine that is gone, and the server would refuse to start. Clear those records as a Cloud home's start does.
  node --input-type=module -e '
    const { clearRecordsFromOtherMachines } = await import(process.argv[1]);
    for (const { path } of clearRecordsFromOtherMachines(process.argv[2])) console.log(`Cleared ${path}, left from before a rebuild.`);
  ' "$here/../../electron/data-dir-lease.mjs" "${OMB_DATA_DIR:-$HOME/.openmausbot}" || true
  # tini -s: the bots' shells and browsers leave exited processes behind, and a codespace's PID 1 is not this image's init.
  init=()
  if [ -x /usr/bin/tini ]; then init=(/usr/bin/tini -s --); fi
  (cd "$app" && OMB_TUNNEL_SOCKET="$run/http.sock" OMB_WEBHOOK_SOCKET="$run/hooks.sock" \
    OMB_PUBLIC_URL="$public" OMB_WEBHOOK_PUBLIC_URL="$public" OMB_SERVER_NAME="${RICOBOT_SERVER_NAME:-RicoBot}" \
    OMB_CLI_PREFIX="openmausbot" \
    setsid nohup "${init[@]}" node dist-server/server-launcher.js > "$run/server.log" 2>&1 < /dev/null &)
fi

if ! front_up; then
  setsid nohup node "$here/front.mjs" --listen "127.0.0.1:${port}" --public "$public" \
    --socket "$run/http.sock" --hooks "$run/hooks.sock" > "$run/front.log" 2>&1 < /dev/null &
fi

for _ in $(seq 1 90); do
  if healthy && front_up && [ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:${port}/api/health")" = 200 ]; then
    echo "RicoBot is running at $public"
    bash "$here/add-team.sh" --first-run || echo "The starter team could not be added. Run: bash deploy/codespace/add-team.sh" >&2
    exit 0
  fi
  sleep 1
done
echo "RicoBot did not start. Last lines of its log:" >&2
tail -20 "$run/server.log" >&2 || true
exit 1
