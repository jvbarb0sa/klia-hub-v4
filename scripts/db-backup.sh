#!/bin/bash
# KLIA HUB ► Backup do banco Supabase
#
# Gera um backup completo e restaurável em três arquivos (roles / schema / data),
# conforme o procedimento oficial do Supabase para migração e restore.
#
# Uso:
#   SUPABASE_DB_PASSWORD='...' ./scripts/db-backup.sh
#   SUPABASE_DB_URL='postgresql://...' ./scripts/db-backup.sh
#
# Variáveis:
#   SUPABASE_DB_URL          Connection string completa. Tem precedência sobre tudo.
#   SUPABASE_DB_PASSWORD     Senha do Postgres; a URL é montada a partir do ref.
#   BACKUP_PROJECT_REF       Ref do projeto (default: project_id do supabase/config.toml).
#   BACKUP_DIR               Destino dos backups (default: ./backups).
#   BACKUP_RETENTION_DAYS    Backups mais antigos que isso são apagados (default: 30).
#   BACKUP_ALLOW_REF_MISMATCH=1  Permite alvo diferente do config.toml (use com cuidado).

set -euo pipefail

cd "$(dirname "$0")/.."

BACKUP_DIR="${BACKUP_DIR:-backups}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"
CONFIG_REF="$(sed -nE 's/^[[:space:]]*project_id[[:space:]]*=[[:space:]]*"([^"]+)".*/\1/p' supabase/config.toml 2>/dev/null | head -1)"
PROJECT_REF="${BACKUP_PROJECT_REF:-$CONFIG_REF}"

echo ""
echo "╔═══════════════════════════════════════════════════════╗"
echo "║         KLIA HUB ► BACKUP DO BANCO DE DADOS           ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""

# ─── Preflight ────────────────────────────────────────────────────────────────

fail() { echo "❌ $1" >&2; exit 1; }

# `supabase db dump` roda o pg_dump dentro de um container; sem daemon não há backup.
docker info >/dev/null 2>&1 || fail "Docker não está rodando. O 'supabase db dump' executa o pg_dump em container — suba o Docker Desktop e tente de novo."

[ -n "$PROJECT_REF" ] || fail "Não consegui determinar o projeto. Defina BACKUP_PROJECT_REF ou SUPABASE_DB_URL."

# Monta a connection string. A senha é percent-encoded porque o CLI exige a URL
# codificada e senhas do Supabase costumam trazer caracteres reservados.
if [ -n "${SUPABASE_DB_URL:-}" ]; then
    DB_URL="$SUPABASE_DB_URL"
    URL_REF="$(printf '%s' "$DB_URL" | sed -nE 's#.*(db\.|postgres\.)([a-z]{20}).*#\2#p' | head -1)"
else
    [ -n "${SUPABASE_DB_PASSWORD:-}" ] || fail "Defina SUPABASE_DB_PASSWORD (ou SUPABASE_DB_URL). Nunca passe a senha como argumento — ela ficaria no histórico do shell."
    ENCODED_PASS="$(SUPABASE_DB_PASSWORD="$SUPABASE_DB_PASSWORD" node -e 'process.stdout.write(encodeURIComponent(process.env.SUPABASE_DB_PASSWORD))')"
    DB_URL="postgresql://postgres:${ENCODED_PASS}@db.${PROJECT_REF}.supabase.co:5432/postgres"
    URL_REF="$PROJECT_REF"
fi

# O CLI está linkado a um projeto que NÃO é o do app. Um `--linked` distraído
# faria backup do banco errado, então o alvo é sempre explícito e conferido.
if [ -n "$URL_REF" ] && [ -n "$CONFIG_REF" ] && [ "$URL_REF" != "$CONFIG_REF" ]; then
    if [ "${BACKUP_ALLOW_REF_MISMATCH:-0}" != "1" ]; then
        fail "Alvo ($URL_REF) difere do config.toml ($CONFIG_REF). Se for intencional, rode com BACKUP_ALLOW_REF_MISMATCH=1."
    fi
    echo "⚠️  Alvo ($URL_REF) difere do config.toml ($CONFIG_REF) — prosseguindo por BACKUP_ALLOW_REF_MISMATCH=1."
fi

# db.<ref>.supabase.co só publica AAAA. Sem saída IPv6 (típico de runner de CI)
# a conexão direta falha e é preciso usar o pooler, que tem IPv4.
DB_HOST="$(printf '%s' "$DB_URL" | sed -nE 's#^[a-z]+://[^@]*@([^:/]+).*#\1#p')"
case "$DB_HOST" in
    db.*.supabase.co)
        if ! curl -s -6 -o /dev/null --max-time 8 https://ifconfig.co 2>/dev/null; then
            fail "O host direto ($DB_HOST) é IPv6-only e esta máquina não tem saída IPv6. Use a connection string do pooler (Session mode) em SUPABASE_DB_URL."
        fi
        ;;
esac

STAMP="$(date +%Y-%m-%d_%H%M%S)"
DEST="$BACKUP_DIR/$STAMP"
mkdir -p "$DEST"

# Um backup pela metade é pior que nenhum: se algo falhar, o diretório some.
trap 'rc=$?; if [ $rc -ne 0 ]; then rm -rf "$DEST"; echo ""; echo "❌ Backup falhou — diretório parcial removido."; fi; exit $rc' EXIT

echo "▶ Projeto:  $PROJECT_REF"
echo "▶ Destino:  $DEST"
echo ""

# ─── Dump ─────────────────────────────────────────────────────────────────────

# A senha aparece na connection string; qualquer erro do CLI é filtrado antes de
# chegar ao terminal ou ao log do CI.
redact() { sed -E 's#(://[^:@/]+):[^@]*@#\1:****@#g'; }

dump() {
    local label="$1" out="$2"; shift 2
    echo "▶ $label..."
    if ! npx --yes supabase db dump --db-url "$DB_URL" -f "$out" "$@" 2>&1 | redact; then
        fail "Falha no dump de $label."
    fi
    [ -s "$out" ] || fail "O dump de $label saiu vazio."
}

dump "Roles"  "$DEST/roles.sql"  --role-only
dump "Schema" "$DEST/schema.sql"
# storage.buckets_vectors e storage.vector_indexes são mantidas pela plataforma e
# quebram o restore se vierem no dump de dados.
dump "Dados"  "$DEST/data.sql"   --data-only --use-copy \
    -x "storage.buckets_vectors" -x "storage.vector_indexes"

# ─── Empacotamento ────────────────────────────────────────────────────────────

echo ""
echo "▶ Comprimindo e gerando checksums..."
( cd "$DEST" && gzip -9 -- *.sql && shasum -a 256 -- *.sql.gz > SHA256SUMS )

cat > "$DEST/RESTORE.md" <<EOF
# Restore — backup de $STAMP

Projeto de origem: \`$PROJECT_REF\`
Gerado por: \`scripts/db-backup.sh\`

## Conferir integridade

\`\`\`bash
cd "$DEST" && shasum -a 256 -c SHA256SUMS
\`\`\`

## Restaurar

\`\`\`bash
cd "$DEST" && gunzip -k roles.sql.gz schema.sql.gz data.sql.gz

psql \\
  --single-transaction \\
  --variable ON_ERROR_STOP=1 \\
  --file roles.sql \\
  --file schema.sql \\
  --command 'SET session_replication_role = replica' \\
  --file data.sql \\
  --dbname "\$SUPABASE_DB_URL"
\`\`\`

\`session_replication_role = replica\` desliga triggers e checagem de FK durante a
carga, para que a ordem das tabelas no dump não importe.

## Fora do escopo deste backup

Os arquivos do Storage não entram aqui — o dump traz apenas os metadados dos
objetos em \`storage.objects\`. Os binários vivem no S3 do projeto e precisam ser
copiados à parte.
EOF

# ─── Retenção ─────────────────────────────────────────────────────────────────

pruned=0
while IFS= read -r old; do
    rm -rf "$old"; pruned=$((pruned + 1))
done < <(find "$BACKUP_DIR" -mindepth 1 -maxdepth 1 -type d -mtime "+$BACKUP_RETENTION_DAYS" 2>/dev/null)

trap - EXIT

echo ""
echo "✅ Backup concluído."
echo ""
du -h "$DEST"/*.gz | sed 's/^/   /'
echo ""
echo "   Restore: $DEST/RESTORE.md"
[ "$pruned" -gt 0 ] && echo "   $pruned backup(s) além de $BACKUP_RETENTION_DAYS dias removido(s)."
exit 0
