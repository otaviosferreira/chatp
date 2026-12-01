#!/bin/sh
set -eu

if ! command -v clamdscan >/dev/null 2>&1; then
  echo "clamdscan is required; run this inside the scanner container." >&2
  exit 2
fi

tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT INT TERM
test_file="$tmpdir/eicar.com"

# EICAR is a harmless, industry-standard antivirus test signature.
# The signature is created only in a temporary directory and never committed.
printf '%s' 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*' > "$test_file"

set +e
clamdscan --config-file=/etc/clamav/clamd.conf --no-summary "$test_file"
result=$?
set -e

if [ "$result" -eq 1 ]; then
  echo "PASS: ClamAV detected the EICAR test signature."
  exit 0
fi

if [ "$result" -eq 0 ]; then
  echo "FAIL: ClamAV reported the EICAR test signature as clean." >&2
  exit 1
fi

echo "FAIL: ClamAV scan failed with exit code $result." >&2
exit "$result"
