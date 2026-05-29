## Fase 4 — Camada de Inteligência Operacional

Objetivo: a agenda deixa de ser visualização de eventos e passa a ser leitura de operação. Tudo construído sobre os dados já enriquecidos na Fase 3 (`projectName`, `ownerName`, `statusLabel`, `priority`). Nenhuma migração, nenhum RPC novo.

Aplica-se o mandato Anti‑IA: sem cards inflados, sem badges decorativos, sem cores extra. Densidade alta, hierarquia tipográfica, monoespaçado para números.

---

### 1. Insights Bar (topo, acima das views)

Faixa única, ~36px de altura, abaixo do header, acima da view ativa. Substitui hoje a ausência de leitura agregada.

Conteúdo (calculado client-side a partir de `rawEvents` no `rangeStart/rangeEnd`):

```
Esta semana   18 atividades   3 atrasadas   2 decisões pendentes   Pico: qua 16   [Modo executivo]
```

- "atrasadas" = `priority === 'critical'` (deadlines vencidos)
- "decisões pendentes" = categoria `cliente` (approval/call) com `statusLabel ∈ {Pendente, Hoje}`
- "Pico" = dia com maior contagem na janela
- Tipografia: label em `text-[11px] uppercase tracking-[0.1em] text-muted-foreground`, números em `font-mono-data tabular-nums text-foreground`
- Sem ícones decorativos; apenas dots de categoria quando necessário
- Clicar em "3 atrasadas" filtra rapidamente (toggle hiddenTypes para deixar só `deadline` críticos)

Arquivo novo: `src/components/agenda/InsightsBar.tsx`. Hook auxiliar `useAgendaInsights(events, rangeStart, rangeEnd)` em `src/hooks/useAgendaInsights.ts` (pure, memoizado).

---

### 2. Heatmap operacional (Month view)

Refino do `MonthView` atual — não é view nova. Cada célula de dia ganha:

- Faixa de intensidade no fundo (`bg-foreground/[0.02 → 0.12]`) proporcional à carga normalizada do mês (`count / maxCount`). 5 níveis discretos para evitar gradiente contínuo (banda Anti‑IA).
- Mini-tally no canto inferior direito: `12 · 3` onde 12=total, 3=críticos. `text-[9.5px] font-mono-data text-muted-foreground`. Aparece só se total > 0.
- Dia "pico" da janela ganha `ring-1 ring-foreground/15` discreto.

Não muda a estrutura de eventos exibidos por célula — apenas a camada de fundo e o tally.

---

### 3. Timeline inteligente (Agenda/List view)

Refino do `AgendaListView` para virar timeline 2-colunas estilo Linear/Things:

```
09:00  ┃  Reunião comercial
       ┃  UFV Brasília · João Pereira · Decisão pendente
       ┃
14:00  ┃  Prazo: Liberação ART
       ┃  UFV Goiânia · — · Atrasado há 2 dias
```

- Coluna esquerda fixa (56px): hora em `font-mono-data text-[12px]`, sem AM/PM.
- Régua vertical (`border-l border-border`) ligando os eventos do mesmo dia.
- Linha 1: título (existente).
- Linha 2 (Fase 3, já existe): `projectName · ownerName · statusLabel` — manter, refinar densidade.
- Indicador de prioridade: dot de 6px na régua (cor da categoria) — substitui badge atual em casos `normal`. Crítico/high mantém chip de status.
- Agrupador "HOJE" já existe; reforçar com label "agora" na hora corrente (pequena linha horizontal vermelho/primário cruzando a régua).

Sem novos componentes; tudo dentro do `AgendaListView.tsx`.

---

### 4. Modo executivo

Toggle no header (botão `Executivo` ao lado de `Filtros`). Quando ligado:

- Esconde tudo exceto categorias `prazo`, `cliente` (decisões) e eventos com `priority ∈ {critical, high}`.
- Insights Bar muda foco: mostra `Decisões pendentes`, `Prazos críticos`, `Riscos da semana`.
- Estado em `useState` local (não persiste em URL nesta fase).
- Visual do botão: pressed = `bg-foreground text-background` (mesmo padrão de "Novo evento" invertido), sem cor extra.

Implementado em `InternalAgenda.tsx` como derivação adicional de `visibleEvents`.

---

### Arquivos tocados

```
NEW  src/components/agenda/InsightsBar.tsx
NEW  src/hooks/useAgendaInsights.ts
EDIT src/pages/internal/InternalAgenda.tsx     (insights bar, executive toggle, derived filter)
EDIT src/components/agenda/MonthView.tsx       (heatmap bg + tally + pico ring)
EDIT src/components/agenda/AgendaListView.tsx  (régua vertical + dot priority + linha agora)
```

Nenhuma alteração em `types.ts`, RPC, RLS, migrations. Tudo client-side sobre os dados já existentes.

### Resultado esperado
9/10 → produto premium. A agenda passa a responder, sem clique, às 3 perguntas executivas: **o que está pegando fogo, o que depende de mim, onde está o pico**.