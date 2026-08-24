#!/bin/bash
# KLIA HUB ► Auditoria de SPF / DKIM / DMARC
#
# Verifica se o domínio remetente está autenticado corretamente e aponta o que
# falta. Rode antes e depois de mexer no DNS.
#
# Uso:
#   ./scripts/check-email-dns.sh [dominio]
#
# Sai com código 1 se houver algo que jogue e-mail em spam.

set -uo pipefail

DOMAIN="${1:-klengenharia.com.br}"
PROBLEMS=0

ok()   { echo "  ✅ $1"; }
warn() { echo "  ⚠️  $1"; }
bad()  { echo "  ❌ $1"; PROBLEMS=$((PROBLEMS + 1)); }

txt() { dig +short TXT "$1" 2>/dev/null | tr -d '"'; }

echo ""
echo "╔═══════════════════════════════════════════════════════╗"
echo "║      KLIA HUB ► AUTENTICAÇÃO DE E-MAIL                ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""
echo "Domínio: $DOMAIN"
echo ""

# O domínio precisa existir antes de qualquer outra checagem fazer sentido.
if [ -z "$(dig +short SOA "$DOMAIN")" ] && [ -z "$(dig +short NS "$DOMAIN")" ]; then
    bad "O domínio não existe (NXDOMAIN). Nenhum e-mail enviado com este remetente pode ser autenticado."
    echo ""
    exit 1
fi

# ─── SPF ──────────────────────────────────────────────────────────────────────

echo "▶ SPF"
SPF="$(txt "$DOMAIN" | grep -i '^v=spf1' | head -1)"

if [ -z "$SPF" ]; then
    bad "Nenhum registro SPF na raiz."
else
    echo "  $SPF"

    # O RFC 7208 corta o SPF em 10 lookups DNS. Passar disso não degrada: vira
    # PermError e o SPF falha para todo mundo, inclusive quem já funcionava.
    TOTAL=0
    count_spf() {
        local d="$1" depth="${2:-0}" rec m t
        [ "$depth" -gt 10 ] && return
        rec=$(txt "$d" | grep -i '^v=spf1' | head -1)
        [ -z "$rec" ] && return
        for m in $rec; do
            m="${m#+}"
            case "$m" in
                include:*)  TOTAL=$((TOTAL+1)); t="${m#include:}";  count_spf "$t" $((depth+1)) ;;
                redirect=*) TOTAL=$((TOTAL+1)); t="${m#redirect=}"; count_spf "$t" $((depth+1)) ;;
                a|a:*|mx|mx:*|ptr|ptr:*|exists:*) TOTAL=$((TOTAL+1)) ;;
            esac
        done
    }
    count_spf "$DOMAIN"

    if [ "$TOTAL" -gt 10 ]; then
        bad "$TOTAL lookups DNS (limite 10) — PermError: o SPF falha para TODOS os remetentes."
    elif [ "$TOTAL" -ge 9 ]; then
        warn "$TOTAL lookups DNS de 10 — sem margem. Não adicione include na raiz; use um subdomínio de envio."
    else
        ok "$TOTAL lookups DNS de 10 (folga: $((10 - TOTAL)))."
    fi

    case "$SPF" in
        *" -all"*) ok "Termina em -all (rejeita quem não está na lista)." ;;
        *" ~all"*) warn "Termina em ~all (softfail). Só endureça para -all depois de confirmar que todos os remetentes legítimos passam." ;;
        *" ?all"*) bad "Termina em ?all (neutro) — na prática não protege nada." ;;
    esac
fi
echo ""

# ─── DKIM ─────────────────────────────────────────────────────────────────────

echo "▶ DKIM"
FOUND_DKIM=0
for sel in default mail dkim resend google s1 s2 selector1 selector2 k1 smtp; do
    REC="$(txt "$sel._domainkey.$DOMAIN" | grep -i 'v=DKIM1' | head -1)"
    if [ -n "$REC" ]; then
        ok "Seletor '$sel' publicado."
        FOUND_DKIM=$((FOUND_DKIM + 1))
    fi
done

# A Resend assina via Easy DKIM da Amazon: três CNAMEs com seletor aleatório
# apontando para *.dkim.amazonses.com. O seletor só é conhecido depois de criar
# o domínio no painel, então aqui apenas sinalizamos se algum já existe.
if dig +short CNAME "*._domainkey.$DOMAIN" 2>/dev/null | grep -q 'dkim.amazonses.com'; then
    ok "DKIM da Resend (CNAME para amazonses) presente."
    FOUND_DKIM=$((FOUND_DKIM + 1))
fi

if [ "$FOUND_DKIM" -eq 0 ]; then
    bad "Nenhum seletor DKIM encontrado."
else
    echo "  ($FOUND_DKIM seletor(es) — cada provedor de envio precisa do seu.)"
fi
echo ""

# ─── DMARC ────────────────────────────────────────────────────────────────────

echo "▶ DMARC"
DMARC="$(txt "_dmarc.$DOMAIN" | grep -i '^v=DMARC1' | head -1)"

if [ -z "$DMARC" ]; then
    bad "Nenhum registro DMARC. Sem ele, Gmail e Outlook tratam o domínio como não confiável."
else
    echo "  $DMARC"

    case "$DMARC" in
        *p=reject*)     ok "Política p=reject (máxima proteção)." ;;
        *p=quarantine*) warn "Política p=quarantine. Suba para p=reject quando os relatórios estiverem limpos." ;;
        *p=none*)       bad "Política p=none — só monitora, não bloqueia spoofing." ;;
    esac

    # sp= governa os subdomínios. Deixar em none abre a porta para spoofing via
    # qualquer.dominio.com.br, que herda a reputação da marca.
    case "$DMARC" in
        *sp=none*) bad "sp=none deixa TODOS os subdomínios sem política — vetor de spoofing." ;;
        *sp=*)     ok "Política de subdomínio definida." ;;
        *)         ok "Sem sp= (subdomínios herdam a política principal)." ;;
    esac

    case "$DMARC" in
        *rua=*) ok "Relatórios agregados (rua) configurados." ;;
        *)      warn "Sem rua= — você não recebe relatório nenhum e fica cego." ;;
    esac
fi
echo ""

# ─── Subdomínio de envio (Resend) ─────────────────────────────────────────────

echo "▶ Subdomínio de envio (send.$DOMAIN)"
SEND_SPF="$(txt "send.$DOMAIN" | grep -i '^v=spf1' | head -1)"
SEND_MX="$(dig +short MX "send.$DOMAIN")"

if [ -z "$SEND_SPF" ] && [ -z "$SEND_MX" ]; then
    warn "Não configurado. É aqui que o SPF da Resend deve morar, para não consumir lookups da raiz."
else
    [ -n "$SEND_SPF" ] && ok "SPF: $SEND_SPF" || bad "Falta o TXT de SPF em send.$DOMAIN"
    [ -n "$SEND_MX" ]  && ok "MX: $(echo "$SEND_MX" | tr '\n' ' ')" || bad "Falta o MX de bounces em send.$DOMAIN"
fi
echo ""

# ─── Resultado ────────────────────────────────────────────────────────────────

echo "╔═══════════════════════════════════════════════════════╗"
if [ "$PROBLEMS" -eq 0 ]; then
    echo "║  ✅ Nenhum problema crítico                            ║"
    echo "╚═══════════════════════════════════════════════════════╝"
    echo ""
    exit 0
fi
echo "║  ❌ $PROBLEMS problema(s) crítico(s)                            ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo ""
exit 1
