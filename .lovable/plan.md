## Diagnóstico

Hoje o sistema tem 10 `EventType` (meeting, site_visit, internal_task, focus_block, training, time_off, other, deadline, call, approval), cada um com sua própria cor via `EVENT_TYPE_TOKENS`. Resultado: 10 cores diferentes na tela, todas com peso parecido — o olho não tem âncora. "Bate o olho, não entende o que importa."

Solução: introduzir uma **camada de categoria** acima do tipo. A cor passa a vir da categoria (poucas, fortes, semânticas). O tipo continua existindo como **rótulo de sub-classificação**, mas perde a função de cor primária.

---

## Sistema de categorias

6 categorias. Cor, ícone, peso semântico.

| Categoria | Cor (token) | Ícone | Comportamento | Tipos mapeados |
|-----------|-------------|-------|---------------|----------------|
| **Prazo** | `--status-error` (vermelho) | `AlertTriangle` | Vencido = saturado + chip "atrasado" | `deadline` |
| **Cliente** | `--chart-1` (azul) | `Users` | Aprovação pendente = ring | `approval`, `call` |
| **Reunião** | `--chart-3` (roxo) | `Calendar` | Em andamento = "Ao vivo" | `meeting` |
| **Operação** | `--primary` (laranja KL) | `HardHat` | Foco/bloqueio com hachura sutil | `site_visit`, `internal_task`, `focus_block`, `training` |
| **Entrega** | `--chart-2` (verde) | `Package` | Reservado p/ projeções futuras de marcos de entrega | `—` (placeholder) |
| **Ausência** | `--muted-foreground` (cinza) | `Palmtree` | Sem peso visual, fundo neutro | `time_off`, `other` |

Decisão: "Financeiro" sai da lista — no KL Control eventos financeiros são **Prazos** (parcela vencendo = deadline). Não duplicar.

---

## Mudanças

### 1. `src/components/agenda/types.ts` — sistema de categorias

Adicionar:
```ts
export type EventCategory =
  | 'prazo' | 'cliente' | 'reuniao' | 'operacao' | 'entrega' | 'ausencia';

export interface EventCategoryToken {
  label: string;
  icon: LucideIcon;
  bgClass: string;       // fundo do card
  borderClass: string;   // barra lateral
  textClass: string;     // ícone + texto colorido
  badgeClass: string;    // chip de categoria
  dotClass: string;      // dot/glyph
}

export const EVENT_CATEGORIES: Record<EventCategory, EventCategoryToken> = { ... };

export const TYPE_TO_CATEGORY: Record<EventType, EventCategory> = {
  deadline: 'prazo',
  approval: 'cliente',
  call: 'cliente',
  meeting: 'reuniao',
  site_visit: 'operacao',
  internal_task: 'operacao',
  focus_block: 'operacao',
  training: 'operacao',
  time_off: 'ausencia',
  other: 'ausencia',
};

export function getCategoryFor(event: CalendarEvent): EventCategoryToken {
  return EVENT_CATEGORIES[TYPE_TO_CATEGORY[event.eventType]];
}
```

`EVENT_TYPE_TOKENS` permanece (continua exportado, label/icon usados nos filtros) mas suas classes de cor ficam **deprecadas para uso visual**. Componentes passam a ler de `EVENT_CATEGORIES` via `getCategoryFor`.

### 2. `EventBlock.tsx` — semana
- Substitui `EVENT_TYPE_TOKENS[event.eventType]` por `getCategoryFor(event)`.
- Ícone do canto = ícone da **categoria** (Users/HardHat/Calendar/AlertTriangle).
- Adiciona, abaixo do título, em `text-[9px] uppercase tracking-wider opacity-60`, o **rótulo do tipo específico** (Visita de obra, Treinamento, etc.) — só quando `!compact`.
- Mantém overdue deadline override.

### 3. `MonthView.tsx` — pill mensal
- Pill usa cor da categoria.
- Ícone = categoria.
- Mix de dots no header do dia usa **categorias** em vez de tipos (resultado: máximo 6 cores ao invés de 10, lê mais limpo).

### 4. `AgendaListView.tsx` — lista
- `border-l-[3px]` do card vem da categoria.
- Badge à direita = **categoria** (Prazo / Cliente / Operação / Reunião / Ausência), não o tipo.
- O nome do tipo específico vira sub-info na meta-row (`Visita de obra · 14h00`), em `text-muted-foreground`.
- Hoje o número 32px na col 1 ganha um chip discreto "HOJE" quando `isToday` (reforço de ESTOU AQUI).

### 5. `InternalAgenda.tsx` — Popover de filtros
- Grupos `AGENDA` e `OUTROS MÓDULOS` são substituídos por grupos por **categoria** (`Prazo`, `Cliente`, `Reunião`, `Operação`, `Ausência`).
- Cada grupo lista os tipos que pertencem a ele.
- Hidden state continua sendo por `EventType` (não quebra dados/queries), apenas a apresentação muda.

### 6. Reforço "ESTOU AQUI"
- **Week:** já tem coluna quente + label HOJE no header (Fase 1). OK.
- **Month:** dia atual já tem barra vermelha + bg quente. Adicionar `ring-1 ring-primary/20` na célula de hoje para fechar.
- **List:** chip "HOJE" no número 32px da col 1.

---

## Arquivos

```
src/components/agenda/types.ts             — EVENT_CATEGORIES + TYPE_TO_CATEGORY + getCategoryFor
src/components/agenda/EventBlock.tsx       — usa categoria + sub-label do tipo
src/components/agenda/MonthView.tsx        — pill + dots por categoria + ring hoje
src/components/agenda/AgendaListView.tsx   — borda/badge por categoria + chip HOJE
src/pages/internal/InternalAgenda.tsx      — popover de filtros agrupado por categoria
```

Sem migration. Sem mudança no schema, em queries, em RLS ou em dados. 100% camada de apresentação.

---

## Rubrica

- **Subtração**: de 10 cores semi-aleatórias para 6 categorias semânticas. ✓
- **Hierarquia**: vermelho = bloqueia, azul = decisão de cliente, laranja = produção, cinza = informativo. ✓
- **Anti-AI**: chips sólidos, sem gradiente; ícones já existentes na biblioteca; "HOJE" em 9px, não chip inflado. ✓
- **Arquitetura preservada**: tipos, queries, RLS, popover e hidden state intactos. Camada nova só lê. ✓
- **DS tokens**: usa `--status-error`, `--chart-1/2/3`, `--primary`, `--muted-foreground`. Zero cor hardcoded. ✓

Resultado esperado: 7/10 → 8.5/10. O olho lê a tela em ordem (vermelho > azul > laranja > cinza), o usuário identifica HOJE em 0.5s, e os filtros ficam por categoria — alinhados à mesma linguagem visual.
