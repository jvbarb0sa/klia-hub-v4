# Refino editorial — `/internal/costs` (Custos e compras)

Atuar como editor. Sem redesign. Subtrair e calibrar. Densidade Linear/Vercel/Stripe.

## Diagnóstico

Três pontos de fricção, confirmados pelo usuário:

1. **Hero panel poluído** — empilha 6 blocos (KPIs, stacked bar, donut, top fornecedores, anomalias, tendência mensal, heatmap). Donut e heatmap são decorativos e competem com a tendência (que é o gráfico de fato útil). Gradiente `costAreaFill` no AreaChart viola Anti-AI.
2. **Accordion de projeto confuso** — gauge radial circular + barra orçado×realizado + ABC pareto bars + linha "Pendente/Aprovado/Pago" formam quatro camadas competindo por atenção no mesmo header.
3. **Toolbar de filtros** — barra unificada está densa mas mistura search, select, segmented, select, contadores e botão limpar sem ritmo claro; divisores verticais não dão hierarquia, e estado "filtros ativos" não é legível em 1s.

## O que vai mudar

### 1. Hero panel — enxugar moderadamente (`CostHeroPanel.tsx`)

**Remover:**
- `MiniDonut` (categorias já aparecem nas anomalias e categoria-chip por linha)
- `MiniHeatmap` (decorativo, não responde nenhuma pergunta operacional)
- Gradiente `costAreaFill` do AreaChart → preenchimento sólido `hsl(var(--primary)/0.08)`

**Manter:**
- 4 KPIs (Total, Pendente, Aprovado, Pago) com delta mês
- Stacked bar de distribuição por status
- `MonthlyTrendChart` (com gradient removido, dot menor, eixo Y mais discreto)
- `TopVendors` (drill-down útil)
- `AnomalyAlerts` (insight acionável)

**Reorganizar:**
```
┌─────────────────────────────────────────────┐
│ 4 KPIs (linha única)                        │
│ Stacked bar finíssima + caption N custos    │
├─────────────────────────────────────────────┤
│ Tendência (col-span-2) │ Top fornecedores   │
│                        │ Anomalias          │
└─────────────────────────────────────────────┘
```

Padding interno reduzido (`p-4` → `p-4 md:p-5` mantido, mas `gap` e `mb` calibrados pra densidade). Sem `border-t` redundantes — usar gap.

### 2. Accordion de projeto — header em linha densa (`ProjectCostAccordion.tsx`)

**Remover do header:**
- `RadialGauge` circular
- `MiniABCBars` (mover para dentro do conteúdo expandido, opcional; provavelmente remover)
- Botão extra de chevron-right pra navegar ao projeto (consolidar)

**Novo header (uma linha alta `h-14`):**
```
[▸] Nome do projeto                · 18 itens     [█████░░░ 72%]     R$ pago · R$ aprov · R$ pend     [→]
    insight (se houver, abaixo, text-[10px])      Orçado vs Realizado    valores font-mono-data
```

- Chevron rotativo único à esquerda (já existe)
- Nome `font-semibold text-sm`, contagem em `text-muted-foreground`
- Insight (Lightbulb) como caption discreta — mesma linha se couber, senão segunda linha minúscula
- Barra orçado×realizado fina (`h-1.5`) no centro com porcentagem ao lado
- Resumo Pendente/Aprovado/Pago inline com dot 1.5px (igual hoje, mas sem `pl-6` extra)
- Chevron-right pra navegar continua, agora único elemento à direita

Hover: `bg-muted/20` (não `accent/30`). Sem `border-b` no header quando colapsado — usar separador só quando expandido.

### 3. Toolbar de filtros — hierarquia clara (`InternalCosts.tsx`)

Reorganizar mantendo barra única:

```
┌───────────────────────────────────────────────────────────────┐
│ 🔍 Buscar...        | Projeto ▾ | Categoria ▾ |  P  A  Pg  | filtros: 3 · Limpar │
└───────────────────────────────────────────────────────────────┘
```

- Search ocupa o espaço dominante à esquerda (já está)
- Selects compactos no meio
- Segmented de status à direita (estado ativo `bg-foreground text-background` mantido — já está bom)
- À direita do cluster: badge "N filtros ativos" + botão Limpar (só quando há filtros)
- Trocar contador `12/3` (custos/projetos) por label legível: `12 custos · 3 projetos` em `text-[11px] text-muted-foreground`
- Chip de fornecedor drill-down: continuar inline mas com `bg-muted/40 text-foreground` (não competir com segmented)
- Divisor vertical mais sutil: `bg-border/60` em vez de `bg-border`

### 4. Polimentos transversais

- Header da página: manter título, subtítulo passa a usar `·` consistente, sem `· · ·` confusos
- Botão Exportar: manter como `outline sm h-8` (já está) — sem mudanças
- Stale-pending e over-budget toggles: hoje só existem como state mas não há UI; **não adicionar** — fora de escopo
- Cores de status: já usam `--status-warning/info/success` semanticamente — manter
- Não introduzir nenhum gradiente novo, nenhuma shadow nova, nenhuma pill colorida nova

## Arquivos tocados

- `src/pages/internal/InternalCosts.tsx` — refino toolbar, header da página
- `src/components/costs/CostHeroPanel.tsx` — remoção donut + heatmap, gradiente do chart, reorganização grid
- `src/components/costs/ProjectCostAccordion.tsx` — header single-line, remoção gauge + ABC bars do header

Nenhuma mudança em lógica de negócio, filtros, dados, edge functions ou tipos.

## Critérios de aceite

- Hero panel cabe em ~280px de altura (hoje passa de 500px com donut+heatmap)
- Header do accordion cabe em uma linha visual (~56px) em vez de 3 zonas empilhadas
- Toolbar legível em 1s: "tenho 3 filtros ativos, vejo 12 custos em 3 projetos"
- Nenhum gradiente decorativo, nenhuma pill colorida nova, nenhuma shadow nova
- Rubrica Anti-AI ≥ 4/5
