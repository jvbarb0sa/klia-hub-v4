## Diagnóstico

Hoje três termos rodam no produto sem regra clara — **Atualizações**, **Cronograma** e **Timeline** — para descrever dois conceitos distintos:

1. **Feed cronológico de eventos** (updates + mudanças de etapa + documentos + chamadas + checklist) → rota `/client/timeline` e `/internal/timeline`.
2. **Plano de execução** (lista de etapas com prazos) → seção dentro do detalhe da obra.

Incoerências flagrantes:

- Cliente clica em **"Atualizações"** no menu → cabeçalho da página diz **"Cronograma"** → subtítulo diz **"Timeline de execução"**. Três nomes, uma tela.
- No dashboard cliente, dois atalhos rotulados **"Cronograma"** apontam para `/client/timeline` — que é o feed, não o cronograma. O cronograma real (etapas) vive dentro da obra.
- No painel interno, o item de menu é **"Timeline"**, a página tem título **"Timeline"**, o bottom-nav diz **"Timeline"** — jargão técnico exposto ao usuário.
- No detalhe de obra do cliente já existe uma seção **"Atualizações"** (feed) e outra **"Cronograma"** (etapas) — esse par está correto e deve virar o padrão.

## Regra

| Conceito | Termo único | Onde aparece |
|---|---|---|
| Feed de eventos | **Atualizações** | rotas `/client/timeline` e `/internal/timeline`, navs, atalhos, títulos, command palette |
| Plano de etapas | **Cronograma** | seção de stages dentro do detalhe da obra |
| ~~Timeline~~ | banido na UI | manter só em código (`TimelineEntry`, `getProjectTimeline`, `PaymentTimeline`) — é nomenclatura interna |

## Edits

**Cliente**
- `src/pages/client/ClientTimeline.tsx` — título "Cronograma" → **"Atualizações"**; subtítulo "Timeline de execução das suas obras" → **"Histórico de eventos das suas obras"**; `MobileTimelineFeed title="Cronograma"` → `"Atualizações"` e `subtitle` idem.
- `src/components/client-dashboard/DashboardQuickAccess.tsx` — `label: 'Cronograma'` (linha 91, href `/client/timeline`) → `label: 'Atualizações'`.
- `src/components/client-dashboard/DashboardHeroCard.tsx` — `label: 'Cronograma'` (linha 137, href `/client/timeline`) → `label: 'Atualizações'`.
- `src/components/CommandPalette.tsx` — entrada cliente: ajustar `keywords` removendo "cronograma" (mantendo "timeline histórico etapas").

**Interno**
- `src/layouts/InternalLayout.tsx` — `title: 'Timeline'` → **'Atualizações'** (rota inalterada).
- `src/components/MobileBottomNav.tsx` — `label: 'Timeline'` → **'Atualizações'**.
- `src/components/CommandPalette.tsx` — entrada interna `title: 'Timeline'` → **'Atualizações'**.
- `src/pages/internal/InternalTimeline.tsx` — H1 "Timeline" → **"Atualizações"**; `MobileTimelineFeed title="Timeline"` → **"Atualizações"**.
- `src/pages/internal/InternalProjectDetail.tsx` — collapsible "Timeline do Projeto" → **"Atualizações"**.
- `src/components/UpdateTimeline.tsx` — headers "Timeline de eventos" e "Timeline Unificada" → **"Atualizações"**. `typeConfig.update.label` segue como **"Atualização"** (singular — é o tipo da entrada, não o nome da seção).

**Memória**
- Adicionar `mem://design/vocabulary-updates-vs-schedule` com a regra acima. Atualizar o índice (`mem://index.md`) com 1 linha em Core para fixar o pacto.

## Não tocar

- Rotas `/client/timeline` e `/internal/timeline` — mudança de URL quebraria bookmarks e não foi pedida.
- Tipos/funções de código (`TimelineEntry`, `TimelineEntryType`, `getProjectTimeline`, `PaymentTimeline`) — nomenclatura técnica interna.
- Strings de estado ("Atualizado há X", "Atualizando sessão…") — descrevem ação, não rótulo de seção.
- `ActivityHistoryDialog` filtro `{ value: 'status', label: 'Atualizações' }` — filtro de tipo de evento, vocabulário já correto.
- Seção "Cronograma" dentro do detalhe da obra (lista de etapas) — é exatamente o uso correto e vira o padrão.

## Aceite

1. Cliente que clica em "Atualizações" no menu vê uma tela cujo H1 também diz **"Atualizações"** — sem aparecer "Cronograma" nem "Timeline".
2. Os dois atalhos do dashboard cliente para `/client/timeline` dizem **"Atualizações"**.
3. Painel interno: menu lateral, bottom-nav, command palette, H1 e accordion de detalhe falam **"Atualizações"** em vez de "Timeline".
4. A palavra **"Cronograma"** sobrevive apenas em uma posição na UI: a seção de etapas dentro do detalhe da obra.
5. Nada de URL muda; nada de tipo TS muda.
