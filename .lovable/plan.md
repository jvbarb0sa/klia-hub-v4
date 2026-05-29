## Diagnóstico

As 3 views da Agenda têm o mesmo problema: silhueta correta, contraste operacional zero. Falta o que separa "wireframe bonito" de "ferramenta de trabalho": orientação visual de onde-estou / o-que-é-hoje / o-que-é-fora-de-contexto.

Vamos atuar nas 3 (Mês, Lista, Semana) preservando arquitetura, tokens DS e Anti-AI (sem decoração, sem gradiente solto, sem inflar). Modo refino editorial: nada de redesign de fluxo.

---

## Prioridade 1 — View Mês (`MonthView.tsx`)

**Problema:** dias fora do mês (`bg-muted/30 dark:bg-muted/10`) quase não se distinguem do mês ativo. A grade some.

**Mudanças cirúrgicas:**

1. **Dias fora do mês** — fundo mais fechado e número com presença, sem virar "preto":
   - claro: `bg-muted/60` (atual `/30`) + número em `text-foreground/45` (atual `/25`)
   - escuro: `bg-muted/25` (atual `/10`) + número em `text-muted-foreground/55`
   - hover: `bg-muted/80` claro / `/35` escuro
2. **Dias do mês** mantêm `bg-card`. Número do dia em `text-foreground` (atual `/80`) — mais peso.
3. **Hoje** — manter a barra vermelha à esquerda (já existe), mas trocar `bg-primary/[0.04]` por algo um pouco mais quente: `bg-primary/[0.06]` para dar a sensação de "Maio em primeiro plano".
4. **Grade** — linhas internas sobem de `border-border/30` para `border-border/60`. Resolve a sensação de "planilha sem grid" sem virar Excel.
5. **Glyph de carga** — manter dots de categoria, mas remover o glyph quando o dia está fora do mês (ruído puro). Já não conta, não pinta.

Resultado esperado: mês ativo lê como camada 1, contexto Abril/Junho lê como camada 2, hoje como ponto focal.

---

## Prioridade 2 — View Lista (`AgendaListView.tsx`)

**Problema:** layout em 2 colunas estreitas (88px + 1fr, max-width 880px) num viewport 1758px → a tela inteira fica vazia. Header de dia é fraco, evento parece pílula solta sem peso.

**Redesenho editorial (preserva arquitetura, troca grid e ritmo):**

1. **Container** sobe para `max-w-[1280px]`, padding `24px 32px` (tira a sensação de relatório centralizado num iPad).
2. **Grupo de dia** vira grid de 3 colunas: `[160px_1fr_120px]`
   - **Col 1 (data):** dia da semana em uppercase tracking-wider (12px, font-semibold, `text-muted-foreground`) + número grande (`text-[32px] font-semibold tabular-nums leading-none`) embaixo. "Hoje" troca por accent primary no número.
   - **Col 2 (eventos):** stack de linhas de evento (ver abaixo).
   - **Col 3 (resumo):** contagem `N eventos` em `font-mono-data text-[11px]`, alinhada à direita, + mix de dots.
   - Divider `border-b border-border` entre dias (atual: `/60`, vamos firmar para `border-border`).
3. **Linha de evento** vira card denso: `grid-cols-[88px_1fr_auto]`, `min-h-[56px]`, `bg-muted/30` (atual transparente), `border-l-[3px]` na cor do token (atual: sem barra), `rounded-[6px]`.
   - Col tempo: HH:mm grande (13px font-semibold tabular-nums) + duração embaixo (`10px text-muted-foreground`).
   - Col conteúdo: ícone + título (`13.5px font-semibold`) + meta-row (local · participantes · origem) em `11px text-muted-foreground/80`. `EventStateBadges` mantido.
   - Col à direita: **`PRAZO` vira badge real** (`px-2 py-0.5 rounded-full border border-{token.accent}/30 bg-{token.accent}/5 text-[10px] uppercase tracking-wider font-semibold`) — não mais texto solto.
   - Hover: `bg-muted/50 border-l-{token.accent}`. Selected mantém `ring-primary`.
4. **Remove o "rail" vertical** (linha pontilhada + dots no rail) — era decoração que disputava com o card. Subtração antes de adição.
5. **Header sticky** simplifica: só a coluna 1 (data) fica sticky, sem ribbon translúcido por cima dos eventos.
6. **Eventos `allDay`** continuam, mas a label "Dia inteiro" vira `—` na col de tempo (anti-AI: menos texto repetido).

Resultado: lista lê como timeline operacional densa, evento tem peso de "linha de tabela executiva", `Prazo` lê como categoria.

---

## Prioridade 3 — View Semana (`WeekView.tsx`)

**Problema:** grade sumiu (linhas em `/20` e `/30`), header sem peso, dia de hoje quase invisível (`bg-primary/[0.015]`), régua de horário não comunica "agora".

**Mudanças:**

1. **Header de dia** — altura `h-[68px]` (atual ~56px), `bg-muted/20` no fundo do header inteiro, `border-l border-border/60`. Coluna de hoje no header: `bg-primary/[0.06]` + label `text-primary`.
2. **Dia de hoje (coluna)** sobe de `bg-primary/[0.015]` para `bg-primary/[0.035]`. Quente, sutil, ainda DS-friendly.
3. **Grade** — linhas de hora de `border-border/20` → `border-border/45`. Meia-hora de `/10` → `/25`. Borda lateral de coluna de `/30` → `/50`. Lê como agenda de trabalho, não como tela vazia.
4. **Linha de "agora"** — manter, mas adicionar halo via `shadow-[0_0_0_1px_hsl(var(--status-error)/0.15)]` na linha de 2px. Dot mantido.
5. **Hour gutter** — números `text-muted-foreground/45` → `/70`, `font-medium` → `font-semibold tabular-nums`. Régua precisa ler.
6. **Slot hover** — manter `bg-primary/[0.03]` (já está bom).

---

## Filtros (não mexer)

Popover atual ficou bom segundo o usuário. Manter como está. Pequeno polish opcional (não faz parte deste plano): grupo `0` em `text-muted-foreground/40` — mas só se houver tempo, não é prioridade.

---

## Arquivos

```
src/components/agenda/MonthView.tsx       — tokens de fundo/borda + número
src/components/agenda/AgendaListView.tsx  — grid de 3 cols + card de evento + badge
src/components/agenda/WeekView.tsx        — header + grade + hoje + régua
```

Sem migration. Sem mudança em `EventBlock`, `EventStateBadges`, `EVENT_TYPE_TOKENS`, hooks ou state. 100% presentacional.

---

## Rubrica

- **Subtração**: rail vertical da lista removido, glyph fora-do-mês removido. ✓
- **Densidade**: lista usa 1280px (era 880), evento vira linha com peso real. ✓
- **Anti-AI**: nada de gradiente decorativo, badge real para Prazo, sem inflar header. ✓
- **Hierarquia operacional**: mês ativo > contexto; hoje > resto; agora > agenda. ✓
- **Arquitetura preservada**: zero mudança em tipos, hooks, layout de eventos, drag&drop. ✓
- **DS tokens**: `border-border`, `bg-muted`, `text-foreground`, `primary`, `status-error`. Zero cor hardcoded. ✓
