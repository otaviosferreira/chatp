#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${SUPABASE_DB_URL:?Defina SUPABASE_DB_URL no ambiente; nao salve a URL no repositorio.}"
: "${BACKUP_AGE_RECIPIENT:?Defina BACKUP_AGE_RECIPIENT (chave publica age) no ambiente.}"

for command_name in pg_dump age sha256sum; do
  command -v "$command_name" >/dev/null 2>&1 || {
    echo "Comando obrigatorio ausente: $command_name" >&2
    exit 2
  }
done

pg_dump_major="$(pg_dump --version | sed -E 's/.* ([0-9]+)\..*/\1/')"
if ! [[ "$pg_dump_major" =~ ^[0-9]+$ ]] || [ "$pg_dump_major" -lt 17 ]; then
  echo "Use pg_dump 17 ou superior para o PostgreSQL 17 do ChatP." >&2
  exit 2
fi

backup_dir="${BACKUP_DIR:-./.local-backups}"
mkdir -p "$backup_dir"
chmod 700 "$backup_dir"

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
base_name="chatp-chatapp-dev-$timestamp"
raw_dump="$(mktemp "$backup_dir/.${base_name}.XXXXXX.dump")"
encrypted_tmp="$backup_dir/.${base_name}.partial"
encrypted_file="$backup_dir/${base_name}.dump.age"
checksum_file="$encrypted_file.sha256"

cleanup() {
  rm -f "$raw_dump" "$encrypted_tmp"
}
trap cleanup EXIT INT TERM

echo "Gerando dump logico custom-format do Supabase..."
pg_dump \
  --format=custom \
  --no-owner \
  --no-privileges \
  --no-comments \
  --file="$raw_dump" \
  "$SUPABASE_DB_URL"

if [ ! -s "$raw_dump" ]; then
  echo "O dump retornou vazio; backup cancelado." >&2
  exit 1
fi

echo "Criptografando backup com age..."
age --encrypt --recipient "$BACKUP_AGE_RECIPIENT" --output "$encrypted_tmp" "$raw_dump"
chmod 600 "$encrypted_tmp"
mv "$encrypted_tmp" "$encrypted_file"
sha256sum "$encrypted_file" > "$checksum_file"
chmod 600 "$checksum_file"

echo "Backup criado e criptografado: $encrypted_file"
echo "Checksum: $checksum_file"
echo "O dump temporario sem criptografia foi removido."
