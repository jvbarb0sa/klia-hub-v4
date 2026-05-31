# Activity Heatmap — Internal Dashboard

## Objetivo
Card único, denso, no `InternalDashboard` mostrando a pulsação operacional dos últimos 12 meses: 52 colunas (semanas) × 7 linhas (dias), cada célula colorida pela intensidade de atividade do dia. Lê em ~1 segundo "quando o time mais entregou" e "onde teve buraco".

## Onde entra
`src/pages/internal/InternalDashboard.tsx`, em um novo card full-width logo abaixo da faixa de KPIs e antes do bloco de projetos. Substitui nada; soma um nível de leitura macro que hoje não existe.

## Definição de "atividade" (por dia)
Soma ponderada de 3 fontes já presentes no app:

| Fonte | Peso | Origem |
|---|---|---|
| Updates publicados | 1 | `updates.created_at` (hook `useUpdates`) |
| Etapas concluídas | 2 | `stages` com `status='completed'` e `end_date` no dia |
| Eventos da agenda concluídos/realizados | 1 | `calendar_events` com `starts_at` no dia |

Peso maior pra conclusão de etapa porque é o evento de maior valor operacional. Cálculo 100% client-side em `useMemo`, sem nova query/RPC.

## Componente
Novo arquivo: `src/components/dashboard/ActivityHeatmap.tsx`

- Grid CSS `grid-cols-53 grid-rows-7`, células `w-[11px] h-[11px] rounded-[2px]`.
- 5 níveis de intensidade calculados por quantil sobre os dias não-zero (não por max — evita 1 outlier achatar tudo). Cores via tokens:
  - 0:  `bg-muted/40`
  - 1: `bg-foreground/15`
  - 2: `bg-foreground/30`
  - 3: `bg-foreground/55`
  - 4: `bg-foreground/85`
- Labels de mês acima (jan, fev, mar…) alinhadas à 1ª semana de cada mês.
- Labels de dia à esquerda (Seg, Qua, Sex apenas, pra não poluir).
- Tooltip por célula (radix `Tooltip` já em uso): `"12 nov · 4 atividades (2 etapas concluídas, 1 update, 1 evento)"`.
- Legenda inferior compacta: `Menos ▢▢▢▢▢ Mais`, alinhada à direita.
- Footer com 3 mini-stats inline (totais 12m): `1.247 atividades · 89 etapas concluídas · pico em 14 nov`.

## Card hospedeiro
- Header denso (padrão DS v3): título `text-[13px] font-semibold "Atividade dos últimos 12 meses"` + subtítulo `text-[11px] text-muted-foreground "Updates, conclusões de etapas e eventos da agenda."`
- Sem CTA, sem ícone-bolha em gradiente, sem decoração. Respeita Anti-AI UI Rules.
- `border border-border rounded-[6px] bg-card p-5`.

## Detalhes técnicos
- Range: `subDays(today, 365)` → hoje, alinhado ao domingo anterior (53 colunas garantidas).
- Estrutura: `Map<string /* yyyy-MM-dd */, { updates: number; stages: number; events: number; total: number; weighted: number }>`.
- Quantis: `[0, 0.25, 0.5, 0.75, 0.95]` sobre array de `weighted` > 0.
- Sem nova edge function, sem migração — usa hooks/stores existentes (`useProjectStore`, `useUpdates`, e — se disponível no Internal — `get_user_calendar` já chamado pela Agenda; caso não esteja na home, fallback graceful: usa apenas updates + etapas).
- Performance: 365 células = trivial. `React.memo` no componente.

## Critérios de aceitação
- Card renderiza com dados reais (zero mock).
- Densidade ≥ 1 nível visível em pelo menos 30% das células num projeto ativo.
- Tooltip funciona e mostra breakdown.
- Zero gradiente decorativo, zero pílula colorida, zero CTA.
- Mobile (`md:`): card mantém layout via scroll-X interno apenas no grid (não no card), labels de mês acima permanecem alinhadas.

## Fora do escopo
- Filtro por projeto/usuário (pode vir num refino futuro).
- Clique na célula abrindo a Timeline daquele dia (anotado como follow-up).
- Versão no Portal do Cliente (vetado pelo Clarity Layer).
