## Objetivo

Não melhorar uma tela. **Unificar a linguagem de todos os controles** do painel interno e do portal do cliente, para que tudo pareça sair da mesma fábrica.

Regra-mestre: preservar arquitetura, fluxos e layouts. Só consolidar componentes, estados e tokens. Subtração antes de adição.

---

## Contrato visual (fonte de verdade)

**Alturas (3 únicas):**
- `control-sm` = 36px → chips, icon buttons compactos
- `control-md` = 44px → inputs, selects, search, segmented, botão secundário
- `control-lg` = 48px → CTA principal quando necessário

**Radius:** `rounded-[6px]` em todos. Zero `rounded-full` no painel.

**Tipografia:**
- Controles: `text-[14px] font-medium`
- Inputs: `text-[14px]`
- Labels auxiliares: `text-xs uppercase tracking-[0.12em] text-muted-foreground`
- Placeholder: `text-muted-foreground/45`
- Counters em chips: `text-muted-foreground/65`

**Estados (iguais em tudo):**
- Default: `bg-background border-border text-foreground`
- Subtle: `bg-muted/25`
- Hover: `bg-muted/35` + `border-foreground/20`
- Active filter/chip: `bg-foreground text-background`
- Active segmented item: `bg-background text-foreground shadow-sm`
- Focus: `ring-2 ring-primary/15 border-primary/50`
- Disabled: `bg-muted/20 text-muted-foreground/40`

**Ícones:** `lucide-react`, 16px em controles, 18px em CTA, stroke 1.75.

**Cor de ação:** painel interno = CTA **preto** (foreground). Laranja reservado a marca, status crítico e auth/login. (Coerente com mem://design/anti-ai-ui-rules.)

---

## Componentes base a consolidar

Tudo dentro de `src/components/ui/` + uma camada nova `src/components/ui/controls/`:

1. `Button` (já existe) — revisar variantes, garantir h-9/h-11/h-12, remover sombras pesadas.
2. `IconButton` (novo) — 36/40px, square, ghost/solid.
3. `Input` / `SearchInput` (novo wrapper sobre Input com ícone + clear).
4. `Select` (já existe) — alinhar h-11, hover, menu items h-9.
5. `FilterChip` (novo) — substitui todos os "pills de status" espalhados.
6. `PeriodChips` (novo, composição de FilterChip + label) — usado em Agenda, Timeline, Dashboard.
7. `SegmentedControl` (novo) — Semana/Mês/Lista, Lista/Grid, Cliente/Equipe.
8. `Toolbar` (novo container) — gap, alinhamento e divisórias padronizadas.
9. `Badge` — revisar para não competir com FilterChip.

Cada um com API mínima: `size`, `variant`, `state` quando aplicável. Sem cores hardcoded — só tokens semânticos.

---

## Escopo das fases

**Fase 1 — Inventário (sem editar)**
Mapear, via grep, todos os locais com:
- `h-8|h-10|h-12` em controles
- `rounded-full` no painel
- Chips/segmented inline duplicados
- Selects estilizados localmente
- Botões com classes próprias

Saída: lista curta de hotspots por página.

**Fase 2 — Criar/consertar componentes base**
Implementar `FilterChip`, `SegmentedControl`, `IconButton`, `SearchInput`, `Toolbar`. Ajustar `Button`, `Input`, `Select`, `Badge` para o contrato. Tudo respeitando o teste `src/test/design-system.test.ts`.

**Fase 3 — Migrar páginas (uma por vez, PRs mentais separados)**
Ordem proposta (alto impacto primeiro):
1. Agenda (Semana/Mês/Lista + Novo evento + filtros)
2. Equipe (filtros Todos/Convidados/Ativos/Suspensos + busca + selects)
3. Projetos (status tabs + Lista/Grid + busca)
4. Timeline (período + filtros)
5. Dashboard interno
6. Clientes (empresas)
7. Portal do cliente (Documentos, Aprovações, Tickets, Projetos)

Em cada página: trocar markup local pelos componentes base. **Não mudar layout, não mudar fluxo.**

**Fase 4 — QA visual + congelar**
Checklist de consistência (altura, hover, focus, ativo, radius). Atualizar `mem://design/anti-ai-ui-rules` com a regra: "controles só via componentes base de `ui/controls/`".

---

## O que NÃO faremos

- Não redesenhar telas, hero, cards de conteúdo, gráficos.
- Não mexer em business logic, hooks, edge functions.
- Não introduzir nova lib de UI.
- Não trocar paleta nem tipografia.
- Não mexer em mobile rules / safe-areas já travadas.

---

## Proposta de execução agora

Esse trabalho é grande demais para uma única rodada. Sugiro fatiar assim e você aprovar:

- **Rodada 1 (esta):** Fase 1 (inventário curto) + Fase 2 (criar `FilterChip`, `SegmentedControl`, `IconButton`, `SearchInput`, `Toolbar` + ajustes em `Button`/`Input`/`Select`). Sem migrar nenhuma página ainda. Entrego os componentes prontos e documento como usar.
- **Rodada 2:** Migrar **Agenda** inteira para os componentes novos (caso piloto, mais bagunçado hoje).
- **Rodada 3+:** Você escolhe a próxima página, vamos uma por uma.

Confirma esse fatiamento? Posso começar pela Rodada 1.
