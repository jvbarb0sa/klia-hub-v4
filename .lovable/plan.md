# Fix: tooltip do Gantt sendo clipado por colunas sticky

## Diagnóstico

Nos prints, o tooltip da barra do projeto/etapa aparece cortado: trechos como "essa" e "Resp: Natanael Alves" são cobertos pelas colunas sticky (nome do projeto à esquerda, badge `32%`, linhas vizinhas).

Causa: `src/components/ui/tooltip.tsx` renderiza `TooltipPrimitive.Content` **sem** `TooltipPrimitive.Portal`. Sem portal, o popup nasce dentro do container `.panel overflow-x-auto` do Gantt, herda o stacking context local e fica atrás dos blocos com `bg-card sticky z-10/z-20` (coluna "Projeto/Etapa" e badges).

O `z-dropdown` aplicado no Content não resolve porque ele compete dentro do mesmo contexto sticky, não acima do body.

## Correção

Arquivo único: `src/components/ui/tooltip.tsx`.

- Envolver `TooltipPrimitive.Content` em `TooltipPrimitive.Portal` (igual ao padrão do `popover.tsx` / `dropdown-menu.tsx` do shadcn).
- Manter `z-dropdown` no Content para garantir empilhamento sobre dialogs/sheets quando aplicável.
- Nenhuma mudança de API — todos os tooltips existentes seguem funcionando.

## Por que só esse arquivo

O Gantt já usa `<GanttTooltip>` que delega para o mesmo `TooltipContent`. Subir o componente para Portal resolve a tela inteira sem mexer em `GanttChart.tsx` nem nos z-index das colunas sticky (que precisam continuar sobre a grid/barras).

## Verificação

Após o build, abrir `/internal/timeline`, dar hover em barras próximas da borda esquerda (coluna sticky) e na faixa do "hoje". Tooltip deve flutuar inteiro acima de qualquer coluna/badge, sem clipping.
