## Refino editorial — `/internal/clients` (Empresas)

Atuação como editor: preservar lógica, hooks (`useClientHealthSignals`, `useClientRelationshipSignals`, `useClientFinancialSignals`, `revenueMetricsMap`, `relationshipMap`, `healthMap`) e ações (spotlight, edit, delete, invite, report). Mudar apenas a camada de apresentação. Aplicar veto Anti-AI (sem gradientes, sem pílulas, sem bg colorido decorativo, sem hero inflado).

### 1. Hero: colapsar `ClientRevenueChart` em strip fina

Substituir o componente atual por uma faixa horizontal compacta `RevenueStrip` (novo, ~64px de altura) renderizada inline em `InternalClients.tsx`, sem `Card`/borda colorida:

```
Receita acumulada R$ 2.4M    ▁▂▃▅▆▇  ↑ 12% mês  ·  Top: ACME (R$ 480k) · ZP (R$ 310k) · NOVA (R$ 220k)
```

- Sparkline horizontal (Recharts `Area` 1px stroke, fill `primary/8`, altura 32px, sem eixos, sem tooltip pesado).
- 3 nomes top em `text-[12px] font-medium`, separador `·`.
- Sem título "Receita por cliente", sem legenda, sem botões.
- Mantém o cálculo via `revenueMetricsMap` já existente.
- `ClientRevenueChart` deixa de ser usado na página (mantido no arquivo para reuso no spotlight, se aplicável).

### 2. Filtros: segmented control único

Trocar o array de chips coloridos por um único segmented control estilo Linear:

```
[ Buscar empresa, contato ou email... ]   [ Todas · Atenção 4 · Relacionamento 2 · Risco 1 · Sem obra 3 ]
```

- Container `inline-flex border border-border rounded-[6px] bg-card p-0.5 h-8`.
- Cada item: `h-7 px-3 text-[12px] font-medium text-muted-foreground` → ativo: `bg-muted text-foreground` (sem preto/branco invertido, sem cor).
- Counter discreto `ml-1.5 text-[11px] tabular-nums opacity-60`.
- Busca à esquerda mantém estilo atual (`h-8 text-[13px]`), mas alinhada no mesmo eixo do segmented.
- Remover `motion.div` wrapper desnecessário.

### 3. Tabela: fundir Saúde + Relacionamento em coluna "Status" enxuta

Estrutura nova de colunas:

```
| Empresa (avatar + nome + contato) | CNPJ | Contato (email/tel) | Obras | Status | Última interação | ⋯ |
```

- **Empresa**: avatar `h-8 w-8` (sem dot de saúde sobreposto, sem `ClientHealthBadge variant="compact"` no nome). Nome em `text-[13px] font-semibold`, contato em `text-[11px] text-muted-foreground` na linha abaixo (2 linhas por célula).
- **CNPJ**: `font-mono tabular-nums text-[11px] text-muted-foreground`.
- **Contato**: email em `text-[12px]`, telefone em `text-[11px] text-muted-foreground` abaixo. Sem ícones.
- **Obras**: novo componente `ObrasCell` minimalista — `12 · 3 ativas · 1 risco` em texto, sem bg colorido. Dot vermelho 6px só se `risk > 0`.
- **Status** (substitui Saúde + parte de Relacionamento): único dot 6px (`bg-emerald-500` saudável, `bg-amber-500` atenção, `bg-destructive` risco) + label curto (`Saudável` / `Atenção` / `Risco`) em `text-[12px]`. Mapeado via `healthMap.get(c.id).score`. Sem badge, sem border, sem bg.
- **Última interação** (substitui RelationshipPulseCell denso): apenas `pulse.lastTouchLabel` em `text-[12px]` + abaixo `pulse.nextActionLabel` truncado em `text-[11px] text-muted-foreground`. Sem badge colorido, sem ícones, sem contadores inline de aprovações/reuniões (esses já existem no spotlight). Dot 6px amber/destructive antes do label se `priority !== 'normal'`.
- Remover coluna dedicada "Saúde" e a coluna larga "Relacionamento" atual.
- Sort: manter sort por `company`, `projects`, `health` (renomeado para "Status" no header), `relationship` (renomeado para "Última interação").

### 4. Header da página

- Tipografia já está sóbria; só ajustar: remover `text-status-risk` colorido no contador de "com risco" → usar `text-foreground font-medium` (a palavra "risco" já comunica).
- `border-b border-border` fica.

### 5. Mobile (cards)

Mesmo princípio:
- Remover dot de saúde sobreposto ao avatar e `ClientHealthBadge variant="compact"` ao lado do nome.
- Substituir `RelationshipPulseCell` por 2 linhas de texto (igual à célula desktop).
- `ProjectMiniStatus` vira o mesmo `ObrasCell` em texto.
- Card sem `hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)]` (proibido por DS).

### Arquivos tocados

- `src/pages/internal/InternalClients.tsx` — substitui hero, filtros, header da tabela, células e card mobile.
- Novos helpers locais (dentro do mesmo arquivo, sem novos componentes globais): `RevenueStrip`, `ObrasCell`, `StatusCell`, `LastTouchCell`.
- `src/components/clients/ClientHealthBadge.tsx` — não editar; apenas deixa de ser importado nesta página.
- `src/components/clients/ClientRevenueChart.tsx` — não editar; deixa de ser usado aqui.

### Fora de escopo

- Lógica de health/relationship/revenue (cálculos mantidos).
- Spotlight drawer, edit dialog, invite wizard, create dialog (intocados).
- Demais páginas.

### Rubrica esperada

Anti-AI ≥ 4/5: zero pílulas coloridas, zero bg decorativo, zero redundância de sinal, densidade de informação alta, ritmo Linear/Vercel.
