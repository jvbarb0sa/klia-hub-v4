## Diagnóstico da sidebar atual

Vendo a tela: 180px permanentes para 9 toggles, todos em "0". Quatro problemas:

1. **Triplo cabeçalho** — `FILTROS` + `AGENDA` + `OUTROS MÓDULOS` empilhados criam ruído tipográfico maior que o próprio conteúdo.
2. **Linha do toggle com 4 elementos visuais** — dot colorido + ícone + label + count. O dot e o ícone codificam a mesma informação (tipo).
3. **Counts "0" com mesmo peso de counts >0** — ruído puro; a maior parte do tempo a sidebar inteira é "0 0 0 0 0 0".
4. **180px permanentes para uma decisão rara** — esconder um tipo é ação ocasional, não merece sidebar dedicada. Linear, Vercel, Stripe colocam isso em popover.

## Decisão (Eu decido — direção mais coerente com o KL Control)

**Remover a sidebar e mover os filtros para um popover `Filtros (N)` no header da Agenda.**

Por quê esta é a melhor:
- Subtração antes de adição (Editorial Refinement Mandate).
- Calendário ganha +180px de canvas em todas as resoluções.
- Botão único no header reflete o estado (`Filtros` quando vazio, `Filtros · 3` quando ativo) — mais informativo que a sidebar atual.
- Paridade no mobile, que hoje não tem filtros.
- Reaproveita todos os componentes existentes (`FilterSection`, `FilterToggle`, `EVENT_TYPE_TOKENS`, `hiddenTypes`, `countsByType`). Zero mudança de arquitetura.

## Mudanças

### 1. Header da Agenda — novo botão `Filtros`
Ao lado do view switcher (Semana/Mês/Lista) e antes do `Novo`:

```
[Semana | Mês | Lista]   [Filtros]   [+ Novo]
```

- Botão `ghost`, altura `h-8`, ícone `SlidersHorizontal`, label `Filtros`.
- Badge numérico inline (`Filtros · 3`) só quando `activeFilterCount > 0` — número em `font-mono-data`, em `text-foreground`.
- Abre `Popover` (shadcn) `align="end"`, largura ~260px.

### 2. Popover de filtros
Mesma estrutura de hoje, dentro do popover:

```
Filtros                                  Limpar
─────────────────────────────────────────
▾  AGENDA                                  0
   👥  Reunião                              0
   ⛑   Visita de obra                      0
   ☰   Tarefa interna                      0
   ◎   Bloqueio de foco                    0
   🎓  Treinamento                          0
   🏖   Folga / ausência                    0

▾  OUTROS MÓDULOS                          0
   ⚠   Prazo                                0
   ☎   Chamada                              0
   ⏱   Aprovação                            0
```

- Header do popover: título `Filtros` à esquerda, link `Limpar` à direita (só quando há filtros ativos).
- Grupos colapsáveis mantidos (state `collapsedGroups`).
- Largura confortável (`w-[260px]`) — `Folga / ausência` cabe sem truncar.

### 3. `FilterToggle` — refinamento editorial
- **Remove o dot colorido.** O ícone já carrega a cor do tipo via `text-{token.accentClass}` quando ativo. Um marcador, não dois.
- **Count zero esmaecido para `—`** (em vez de "0") — sinaliza ausência sem competir com counts reais.
- Label em `text-[13px]` (popover tem mais respiro que sidebar 180px).
- Estado off mantém `line-through` decoration (sinal de "ocultado").

### 4. Estado e código
- **Removido**: `sidebarCollapsed`, `setSidebarCollapsed`, `PanelLeftOpen`, `PanelLeftClose` imports.
- **Removido**: todo o bloco `<aside>` colapsado + expandido (~110 linhas).
- **Mantido**: `hiddenTypes`, `collapsedGroups`, `countsByType`, `creatableTypes`, `projectedTypes`, `activeFilterCount`, componentes `FilterSection` e `FilterToggle`.
- **Adicionado**: `<Popover>` + `<PopoverTrigger>` + `<PopoverContent>` shadcn no header existente.

### 5. Mobile
O mesmo botão `Filtros` aparece no header mobile (hoje nem existe filtro no mobile — ganho de paridade). Popover funciona igual.

## Arquivos

- `src/pages/internal/InternalAgenda.tsx` — única mudança real:
  - Remove `<aside>` (linhas ~446–557) e state `sidebarCollapsed`.
  - Adiciona `<Popover Filtros>` no toolbar do header.
  - Ajusta `FilterToggle` (remove dot, count zero → `—`, label `text-[13px]`).
  - Limpa imports `PanelLeftOpen`/`PanelLeftClose`.

Sem migration. Sem mudança de tipos. Sem mudança em `WeekView`/`MonthView`/`AgendaListView` (continuam recebendo a mesma lista filtrada por `hiddenTypes`).

## Rubrica

- **Subtração**: −180px chrome, −1 estado (`sidebarCollapsed`), −2 imports. ✓
- **Densidade**: canvas do calendário ganha +180px. ✓
- **Anti-AI**: zero decoração redundante (dot fora), counts zero suavizados, sem hierarquia inflada. ✓
- **Paridade funcional**: 100% (mesmos toggles, mesmos grupos, mesmo state). ✓
- **Mobile**: ganho — filtros passam a existir. ✓
- **Arquitetura preservada**: hidden/counts/tokens intactos. ✓
