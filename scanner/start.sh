#!/bin/sh
set -eu

# Initial signature download is mandatory. A scanner without definitions
# must not start or report healthy.
su -s /bin/sh clamav -c 'freshclam --stdout --quiet'
touch /var/lib/clamav/.freshclam-last-success
chown clamav:clamav /var/lib/clamav/.freshclam-last-success
chmod 0640 /var/lib/clamav/.freshclam-last-success

if [ ! -f /var/lib/clamav/main.cvd ] && [ ! -f /var/lib/clamav/main.cld ]; then
  echo "ClamAV main definitions are unavailable; refusing to start scanner" >&2
  exit 1
fi
if [ ! -f /var/lib/clamav/daily.cvd ] && [ ! -f /var/lib/clamav/daily.cld ]; then
  echo "ClamAV daily definitions are unavailable; refusing to start scanner" >&2
  exit 1
fi

mkdir -p /run/clamav
chown clamav:clamav /run/clamav
clamd --foreground --config-file=/etc/clamav/clamd.conf &
CLAMD_PID=$!


attempt=0
until clamdscan --config-file=/etc/clamav/clamd.conf --ping 1 >/dev/null 2>&1; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 60 ]; then
    echo "ClamAV daemon did not become ready" >&2
    exit 1
  fi
  sleep 2
done

# Refresh signatures every six hours. Freshness is also checked for every
# health request and scan; a failed refresh eventually makes the service
# unhealthy and all downloads remain blocked.
(
  while true; do
    sleep 21600
    if su -s /bin/sh clamav -c 'freshclam --stdout --quiet'; then
      touch /var/lib/clamav/.freshclam-last-success
      chown clamav:clamav /var/lib/clamav/.freshclam-last-success
      chmod 0640 /var/lib/clamav/.freshclam-last-success
    else
      echo "ClamAV signature refresh failed; scanner will fail closed if stale" >&2
    fi
  done
) &
FRESHCLAM_PID=$!

runuser -u node --preserve-environment -- node /srv/chatp-scanner/server.js &
NODE_PID=$!

terminate() {
  trap - EXIT INT TERM
  kill "$NODE_PID" 2>/dev/null || true
  kill "$FRESHCLAM_PID" 2>/dev/null || true
  kill "$CLAMD_PID" 2>/dev/null || true
  wait "$NODE_PID" 2>/dev/null || true
  wait "$FRESHCLAM_PID" 2>/dev/null || true
  wait "$CLAMD_PID" 2>/dev/null || true
}
trap terminate EXIT INT TERM

wait "$NODE_PID"
