#!/bin/sh
set -eu

# Update signatures on boot. If this fails, clamdscan health checks fail and
# the application will keep every file unavailable for download.
su -s /bin/sh clamav -c 'freshclam --quiet' || true
if [ ! -f /var/lib/clamav/main.cvd ] && [ ! -f /var/lib/clamav/main.cld ]; then
  echo "ClamAV virus definitions are unavailable; refusing to start scanner" >&2
  exit 1
fi
clamd --foreground --config-file=/etc/clamav/clamd.conf &
CLAMD_PID=$!

cleanup() {
  kill "$CLAMD_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

attempt=0
until clamdscan --config-file=/etc/clamav/clamd.conf --ping 1 >/dev/null 2>&1; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 60 ]; then
    echo "ClamAV daemon did not become ready" >&2
    exit 1
  fi
  sleep 2
done

node server.js &
NODE_PID=$!
wait "$NODE_PID"
