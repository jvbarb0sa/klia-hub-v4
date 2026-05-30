---
name: Control Contract (Unified UI controls)
description: Contrato visual único para todos os controles do painel (FilterChip, SegmentedControl, IconButton, SearchInput, Toolbar). Proibido estilizar inline.
type: design
---
# Control Contract — Unified UI controls

Todo controle de filtragem/navegação/ação compacta DEVE usar a camada
`src/components/ui/controls/`. Proibido estilizar chips, segmented,
search ou icon-buttons inline nas páginas.

## Tokens

- Alturas (somente estas): **sm=36px**, **md=44px**, **lg=48px**.
- Radius: sempre `rounded-[6px]`. Zero `rounded-full` no painel.
- Texto de controle: `text-[14px] font-medium`.
- Placeholder: `text-muted-foreground/45`.
- Counter em chip: `text-muted-foreground/65` (ou `text-background/70` se ativo).
- Label auxiliar (PERÍODO, FILTROS…): `text-xs uppercase tracking-[0.12em] text-muted-foreground`.

## Estados (iguais em tudo)

- Default: `bg-background border-border text-foreground`.
- Subtle: `bg-muted/25`.
- Hover: `bg-muted/35` + `border-foreground/20`.
- Active filter/chip: `bg-foreground text-background`.
- Active segmented item: `bg-background text-foreground shadow-sm`.
- Focus: `ring-2 ring-primary/15 border-primary/50`.
- Disabled: `bg-muted/20 text-muted-foreground/40`.

## Cor de ação

- Painel interno: CTA **preto** (foreground).
- Laranja reservado a marca, status crítico e auth/login.
- Ativo de filtro NÃO é CTA — usa preto/foreground, nunca laranja.

## Componentes

- `FilterChip` — filtros rápidos (status/categoria).
- `SegmentedControl` — alternância irmã (Semana/Mês/Lista, Lista/Grid).
- `IconButton` — ação compacta só com ícone (36/40px).
- `SearchInput` — busca padrão (44px).
- `Toolbar` / `ToolbarGroup` / `ToolbarLabel` — container de barras.

## Regras de migração

1. Chip inline → `FilterChip`.
2. Tabs usadas como segmented → `SegmentedControl`.
3. Input + Search icon wrapper → `SearchInput`.
4. `Button variant="ghost" size="icon"` → `IconButton`.
5. Nunca introduzir novas alturas (proibido h-8/h-10/h-12 em controles).

Ver `src/components/ui/controls/README.md` para exemplos.