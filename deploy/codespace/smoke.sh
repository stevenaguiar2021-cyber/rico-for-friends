#!/bin/bash
# Proves the codespace setup once start.sh has run: through front.mjs, with the headers Codespaces' forwarder sends
# (Host and Origin rewritten to localhost, X-Forwarded-*), nothing but the UI shell answers before pairing, a link from
# welcome.sh pairs a browser, that browser's own requests pass the same-origin check while another site's fail, and the
# event stream arrives unbuffered. Run where start.sh ran (the codespace, or a container built from the server stage).
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
run="${RICOBOT_RUN_DIR:-/tmp/ricobot}"
port="${RICOBOT_PORT:-3000}"
F="http://127.0.0.1:${port}"
public="$(cat "$run/public-url")"
forwarded=(-H "Host: localhost:${port}" -H "X-Forwarded-For: 203.0.113.7" -H "X-Forwarded-Proto: https" -H "X-Forwarded-Host: ${public#https://}")
own_origin="https://localhost:${port}"
fail() { echo "FAIL: $*" >&2; tail -20 "$run/server.log" >&2 || true; exit 1; }
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "${forwarded[@]}" "$@"; }
body() { curl -s --max-time 10 "${forwarded[@]}" "$@"; }

grep -qi '<html' <<<"$(body "$F/")" || fail "the UI shell is not served"
grep -q '"app":"openmausbot"' <<<"$(body "$F/api/health")" || fail "health does not answer"
test "$(code "$F/api/bots")" = 403 || fail "the API answers before pairing"
test "$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$F/api/bots")" = 403 || fail "a request with no proxy headers is trusted as local"
echo "ok: closed before pairing, even to a request with no proxy headers"

link="$(bash "$here/welcome.sh" smoke | grep -o 'https://[^ ]*/pair#code=[A-Za-z0-9-]*')" || fail "welcome.sh printed no pairing link"
case "$link" in "$public/pair#code="*) ;; *) fail "the link is not on $public: $link" ;; esac
pcode="${link##*code=}"
echo "ok: welcome.sh printed a link on the codespace's address"

jar="$(mktemp)"
paired="$(curl -s --max-time 10 "${forwarded[@]}" -H "Origin: $own_origin" -c "$jar" -D - -X POST "$F/api/auth/pair" \
  -H 'content-type: application/json' -d "{\"code\":\"$pcode\",\"cookie\":true}")"
grep -qi 'set-cookie: omb_session_' <<<"$paired" || fail "pairing gave no session cookie: $(head -1 <<<"$paired")"
grep -qi 'Secure' <<<"$paired" || fail "the session cookie is not Secure"
grep -q '"via":"cookie"' <<<"$(body -b "$jar" -H "Origin: $own_origin" "$F/api/auth/session")" || fail "the paired browser has no session"
test "$(code -b "$jar" "$F/api/bots")" = 200 || fail "the paired browser cannot list bots"
echo "ok: the link pairs a browser"

# A body the bot route refuses as invalid (400) only after the same-origin check, so nothing is created.
post() { code -b "$jar" -H "Origin: $1" -H 'content-type: application/json' -X POST -d '[]' "$F/api/bots"; }
test "$(post "$own_origin")" = 400 || fail "the browser's own POST (Origin rewritten by the forwarder) is refused as cross-site"
test "$(post "localhost:${port}")" = 400 || fail "the browser's own POST (bare Origin from the forwarder) is refused as cross-site"
test "$(post https://evil.example)" = 403 || fail "another site's POST is accepted"
echo "ok: same-origin holds for the browser's own requests and refuses another site's"

sse="$( (curl -s -N --max-time 4 "${forwarded[@]}" -b "$jar" "$F/api/events" || true) | head -c 64)"
test -n "$sse" || fail "the event stream is buffered"
echo "ok: the event stream arrives unbuffered"

grep -q error <<<"$(body -X POST "$F/hooks/wh_nope")" || fail "hooks do not reach the webhook receiver"
echo "ok: hooks reach the webhook receiver"
rm -f "$jar"
echo "RicoBot codespace smoke: all checks passed"
