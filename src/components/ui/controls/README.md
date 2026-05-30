# UI Controls — Contrato visual unificado

Camada base de **controles** do painel (interno + cliente).
Todo controle de filtragem, navegação ou ação compacta DEVE usar esses componentes.
Não estilize botões, chips, segmented ou search inline nas páginas.

## Contrato

- **Alturas:** sm=36px, md=44px, lg=48px (apenas estas).
- **Radius:** sempre `rounded-[6px]`. Zero `rounded-full` no painel.
- **Texto:** `text-[14px] font-medium`.
- **Estados:**
  - hover: `bg-muted/35` + `border-foreground/20`
  - active filter/chip: `bg-foreground text-background`
  - active segmented: `bg-background text-foreground shadow-sm`
  - focus: `ring-2 ring-primary/15 border-primary/50`
- **Ícones:** `lucide-react` 16px (18px em CTA).
- **Cor de ação:** painel interno = CTA preto. Laranja só em marca/status/auth.

## Componentes

| Componente | Quando usar |
|------------|-------------|
| `FilterChip` | Status, categoria (Todos, Ativos, 7 dias…) |
| `SegmentedControl` | Alternância irmã (Semana/Mês/Lista, Lista/Grid) |
| `IconButton` | Ações compactas só com ícone |
| `SearchInput` | Campo de busca (44px) |
| `Toolbar` / `ToolbarGroup` / `ToolbarLabel` | Container e label para barras de controles |

## Exemplo

```tsx
import {
  Toolbar, ToolbarGroup, ToolbarLabel,
  FilterChip, SegmentedControl, SearchInput, IconButton,
} from "@/components/ui/controls";
import { List, LayoutGrid, Plus } from "lucide-react";

<Toolbar>
  <ToolbarGroup>
    <FilterChip active count={12}>Todos</FilterChip>
    <FilterChip count={3}>Ativos</FilterChip>
    <FilterChip count={1}>Suspensos</FilterChip>
  </ToolbarGroup>

  <ToolbarGroup gap="md">
    <SearchInput value={q} onValueChange={setQ} placeholder="Buscar empresa…" />
    <SegmentedControl
      value={view}
      onValueChange={setView}
      iconOnly
      options={[
        { value: "list", icon: <List />, ariaLabel: "Lista" },
        { value: "grid", icon: <LayoutGrid />, ariaLabel: "Grid" },
      ]}
    />
    <Button><Plus /> Novo</Button>
  </ToolbarGroup>
</Toolbar>
```

## Regras de migração

1. Substitua chips inline (`<button className="px-3 py-1 rounded-full…">`) por `FilterChip`.
2. Substitua tabs Radix usadas como segmented (Semana/Mês/Lista) por `SegmentedControl`.
3. Substitua wrappers de busca (`<Input + Search icon`) por `SearchInput`.
4. Substitua `Button variant="ghost" size="icon"` por `IconButton`.
5. Não introduza novas alturas: use só 36/44/48px.