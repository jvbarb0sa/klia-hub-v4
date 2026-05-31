## Objetivo

Hoje cada tela calcula e rotula percentuais (`progress`), prazos (`daysLeft`/atrasado/urgente) e status (rótulo, cor, tom) à sua maneira. O resultado é divergência visual e semântica entre Dashboard, Obras, Detalhe, Timeline e Resumo semanal — exatamente o que o mandato editorial proíbe. A entrega cria uma **fonte única** consumida por todas as telas, sem alterar regras de negócio nem schema.

## Princípios

- Subtração antes de adição: nada de nova feature, só consolidação.
- Zero mudanças em business logic, cálculo de checklist, ou Supabase. Apenas extração e reuso.
- Vocabulário do Portal do Cliente preservado ("Atenção necessária", "Acima do prazo", sem termos financeiros).
- Anti-AI UI: paleta semântica existente (`status-*`, `--status-warning`, `--status-risk`, etc.), sem novos gradientes ou cores.

## Arquitetura proposta

Três módulos puros em `src/lib/` consumidos por hooks finos, sem estado:

```text
src/lib/
  projectProgress.ts   ← % por projeto/etapa, banda (low/mid/high/done)
  projectDeadline.ts   ← daysLeft, bucket (ok/near/urgent/late), label PT-BR
  projectStatus.ts     ← rótulo, tom semântico, hint (interno vs cliente)
```

Cada módulo expõe:

1. Função pura `compute*(input)` → objeto normalizado.
2. Helper de formatação (`formatDeadlineLabel`, `formatProgressLabel`).
3. Tipo do resultado exportado (`ProgressInfo`, `DeadlineInfo`, `StatusInfo`).

E um hook agregador opcional para casos comuns:

```text
src/hooks/useProjectVitals.ts
  → { progress, deadline, status } para um projeto, já reativo ao
    projectStore + checklistStore. Substitui chamadas espalhadas a
    getProjectProgressWithChecklist + differenceInCalendarDays + StatusBadge.
```

### Contratos

**ProgressInfo**
- `value: number` (0–100, sempre arredondado)
- `band: 'empty' | 'low' | 'mid' | 'high' | 'done'`
- `label: string` (ex.: `"62%"`, `"Concluído"`, `"Sem etapas"`)

**DeadlineInfo**
- `daysLeft: number` (negativo = atrasado)
- `bucket: 'ok' | 'near' | 'urgent' | 'late' | 'done'`
- `tone: 'neutral' | 'warning' | 'risk' | 'success'`
- `shortLabel: string` (ex.: `"12d"`, `"3d acima do prazo"`)
- `contextLabel: string` (ex.: `"Dentro do prazo"`, `"Prazo crítico"`)
- `clientLabel: string` (vocabulário suavizado: `"Acima do prazo"`)
- Limites: late `<0`, urgent `0–6`, near `7–29`, ok `≥30`. Único lugar no código.

**StatusInfo**
- `key: ProjectStatus`
- `label: string` (interno)
- `clientLabel: string` (suavizado)
- `tone: 'success' | 'warning' | 'risk' | 'neutral' | 'info'`
- `tokenClass: string` (mesmas classes do `StatusBadge` atual)

`StatusBadge` passa a ler de `projectStatus.ts` e ganha prop opcional `audience: 'internal' | 'client'` para alternar entre `label` e `clientLabel`.

## Migração das telas

Substituições mecânicas (sem mudar layout, só a origem do dado):

- **Dashboard Internal** (`InternalDashboard.tsx`, `DeadlineRow.tsx`, `DeadlineHeatmap.tsx`, `ProjectCard.tsx`) → `useProjectVitals` + `formatDeadlineLabel`.
- **Obras** (`InternalProjects.tsx`, `ProjectTableRow.tsx`, `ProjectMobileCard.tsx`, `ClientProjects.tsx`) → mesmos helpers; remove `differenceInCalendarDays` inline.
- **Detalhe** (`InternalProjectDetail.tsx`, `ClientProjectDetail.tsx`, `ProjectDetailHero.tsx`, `DashboardHeroCard.tsx`, `DashboardProjectSpotlight.tsx`) → `useProjectVitals` no topo do componente; remove cálculos locais.
- **Timeline** (`InternalTimeline.tsx`, `ClientTimeline.tsx`, `MobileTimelineFeed.tsx`) → `formatDeadlineLabel` para badges e `computeStatus` para tom.
- **Resumo semanal** (`ClientWeeklySummary.tsx`, `send-weekly-reports`/edge function se reusar lógica) → mesma API; edge function recebe port estática JS equivalente (somente leitura, sem React).

Cada arquivo perde imports de `date-fns` que só serviam para esse cálculo, perde branches `isLate/isUrgent` duplicados e usa o `tone`/`label` do helper. Visual não muda — só o ponto de verdade.

## Testes

- `src/test/lib/projectProgress.test.ts`: empty, sem etapas, parcial, completo, override de checklist.
- `src/test/lib/projectDeadline.test.ts`: bordas dos buckets (−1, 0, 6, 7, 29, 30) e label PT-BR.
- `src/test/lib/projectStatus.test.ts`: mapeamento interno vs cliente para todos os `ProjectStatus`.
- Atualizar `design-system.test.ts` se houver assertions sobre rótulos.

## Não-objetivos

- Não tocar em schema, RLS, migrations ou edge functions além de reusar lógica em `send-weekly-reports`.
- Não introduzir nova lib de estado, novo design token, nem refatorar `checklistStore` (continua sendo o cálculo canônico de progresso).
- Não alterar o `ActivityHeatmap` (não usa nenhum desses três conceitos).
- Não mexer em vocabulário financeiro do portal cliente além do que já é regra.

## Critério de aceite

1. `rg "differenceInCalendarDays.*deadline"` retorna apenas `src/lib/projectDeadline.ts`.
2. `rg "getProjectProgressWithChecklist"` aparece só em `checklistStore.ts` e nos novos helpers/hook.
3. Todas as 5 superfícies (Dashboard, Obras, Detalhe, Timeline, Resumo semanal) renderizam % e prazo idênticos para o mesmo projeto.
4. Portal do cliente exibe `clientLabel` em todos os pontos; nenhum "atrasado" cru.
5. Testes novos passam; testes existentes seguem verdes.
