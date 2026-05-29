## Diagnóstico

Hoje cada evento mostra apenas **título + hora + ícone de tipo**. Para um sistema de operação isso é pobre: o usuário precisa abrir o popover para descobrir o básico (de qual projeto é? de quem é? está em que status?). Resultado: a agenda parece um Google Calendar genérico.

A camada de categoria da Fase 2 deu cor e hierarquia. Agora a Fase 3 dá **conteúdo operacional inline**: o usuário lê o card e já sabe o que é, de quem é, de qual obra é e como está — sem clicar.

---

## Modelo de enriquecimento

Cada `CalendarEvent` ganha (opcionalmente) um sub-objeto `enrichment` com 4 campos:

```ts
event.enrichment = {
  projectName?: string;      // "UFV Brasília"
  ownerName?: string;        // "João"
  statusLabel?: string;      // "Em andamento" / "Hoje" / "Atrasado"
  priority?: 'critical' | 'high' | 'medium' | 'normal';
}
```

Fonte por tipo de evento:

| Tipo | projectName | ownerName | statusLabel |
|------|-------------|-----------|-------------|
| `meeting` / `site_visit` / `internal_task` / `focus_block` / `training` | via `relatedEntity` (projeto/stage) se existir | dono do evento (perfil do `userId`) ou 1º attendee | derivado de tempo (Hoje / Em andamento / Concluído / Agendado) |
| `deadline` projetado (stage) | nome do projeto da stage | líder da stage | "Atrasado" se vencido, "Hoje", "Pendente" |
| `deadline` projetado (installment) | nome do projeto | líder do projeto (current_stage) | "Atrasado", "Hoje", "Pendente" |
| `call` / `approval` projetado | nome do projeto | requester / contact | derivado |
| `time_off` / `other` | — | dono do evento | derivado de tempo |

`priority` é derivada (não persistida):
- `critical`: deadline vencido (`isOverdueDeadline`)
- `high`: acontecendo agora **ou** prazo no dia
- `medium`: nas próximas 24h
- `normal`: demais

---

## Mudanças

### 1. `src/components/agenda/types.ts`
Adicionar a interface opcional:
```ts
export interface EventEnrichment {
  projectName?: string;
  ownerName?: string;
  statusLabel?: string;
  priority?: 'critical' | 'high' | 'medium' | 'normal';
}
```
Estender `CalendarEvent` com `enrichment?: EventEnrichment`.
Adicionar helper `derivePriority(event)` e `deriveStatusLabel(event)` (tempo → texto humano em pt-BR, alinhado com a Core rule de "human-centric status language").

### 2. `src/hooks/useAgendaEnrichment.ts` (novo, ~80 linhas)
Hook puro que recebe `events: CalendarEvent[]` e retorna `events` decorados com `enrichment`. Lê de queries já existentes:
- `useProjectsQuery()` — projeto por id
- `useStagesQuery()` — stage por id (leader_id, project_id)
- `useTeamMembersQuery()` — membro por id (nome)
- Pequeno `useQuery` interno para `installments` (apenas id → project_id), evita acoplar a um hook financeiro.

Para `manual` events sem `relatedEntity`, usa `event.userId` consultado no map de profiles via `team_members.email` quando possível; caso contrário usa `attendees[0].name`.

### 3. `src/pages/internal/InternalAgenda.tsx`
Após `useQuery` do calendário, passa `rawEvents` por `useAgendaEnrichment` e usa o resultado como `rawEvents` nas views. Sem mexer em RPC, RLS ou migration.

### 4. `src/components/agenda/EventBlock.tsx` — view Semana
Layout passa a ter **duas linhas operacionais** (quando `!compact` e altura suficiente):
```
[●] Entrega Projeto Solar                    [Ao vivo]
    UFV Brasília · João · Em andamento
    14:00 – 16:00  ·  Sala de reuniões
```
- Linha 1: ícone categoria + título (igual ao atual).
- Linha 2 (nova, `text-[10.5px]`): `projectName · ownerName · statusLabel`. Cada segmento separado por `·` em `text-muted-foreground/70`. Se `enrichment` ausente, omite a linha.
- Linha 3 (já existente): hora + location.
- Tipo (sub-label) só aparece quando categoria ≠ tipo, em 9px no rodapé do card — mantido da Fase 2.

Indicador de prioridade: borda lateral 4px ganha **width 5px** quando `priority === 'critical'`, e um dot pulsante no topo direito quando `priority === 'high'`. Sem chip de prioridade — só sinal visual.

### 5. `src/components/agenda/MonthView.tsx` — pill mensal
Continua em uma linha (espaço apertado). Mudanças mínimas:
- Pill ganha **2ª linha condicional** com `projectName` (se houver) em `text-[10px] truncate opacity-75`, quando a célula tem ≤2 eventos visíveis. Quando houver 3 eventos, só hora+título (mantém densidade).
- Quando `priority === 'critical'`, espessar barra lateral para `border-l-[4px]`.

### 6. `src/components/agenda/AgendaListView.tsx` — view Lista
Substituir a meta-row atual por **chips operacionais** com hierarquia clara:
```
[ícone] Entrega Projeto Solar                       [Prazo]
        UFV Brasília  ·  João  ·  Em andamento
        14:00 (1h)   📍 Sala 3   👥 4
```
- Linha 1: igual.
- Nova linha 2 (operacional): `projectName · ownerName · statusLabel` em 12px, `font-medium`. Esta é a linha que o usuário lê primeiro depois do título.
- Linha 3 (existente): location/attendees/origem em 11px `muted-foreground/80`.
- Chip de status à direita do badge de categoria, quando `statusLabel` ∈ {"Em andamento", "Atrasado", "Hoje"} — usa cor da categoria. Demais status omitidos (reduz ruído).

### 7. Sem alteração em
`EventDetailPopover`, `NewEventDialog`, hooks de mutation, RPC `get_user_calendar`, RLS, migration. Só leitura/derivação.

---

## Arquivos

```
src/components/agenda/types.ts              — EventEnrichment, derivePriority, deriveStatusLabel
src/hooks/useAgendaEnrichment.ts            — novo, decorador puro
src/pages/internal/InternalAgenda.tsx       — usar enrichment antes de passar p/ views
src/components/agenda/EventBlock.tsx        — linha operacional (projeto/dono/status)
src/components/agenda/MonthView.tsx         — pill 2ª linha condicional + reforço critical
src/components/agenda/AgendaListView.tsx    — meta-row operacional + chip status
```

Sem migration. Sem mexer em queries do servidor. Sem novos endpoints. Toda enriquecimento é client-side a partir de hooks que já existem.

---

## Rubrica (mínimo 4/5)

- **Subtração antes da adição**: o popover de detalhe deixa de ser obrigatório para informações básicas → reduz cliques, reduz dependência. ✓
- **Anti-AI UI**: zero chip colorido genérico, zero "badge gratuita". Texto em `·` separado, peso semântico via `font-medium` e cor da categoria. ✓
- **Densidade**: a linha operacional ocupa 1 linha de texto a mais por evento; cabe nos slots da semana e da lista. Month preserva densidade atual. ✓
- **Arquitetura preservada**: nenhum hook ou RPC alterado; tudo é decoração client-side opcional (`enrichment?:`). Se enrichment não chega, layout cai pra Fase 2 sem quebrar. ✓
- **DS tokens & padrão de linguagem**: usa "Em andamento / Atrasado / Hoje / Agendado" conforme regra Core de Human-Centric Status Language. ✓

Resultado esperado: 8.5/10 → 9/10. O usuário lê o card e já sabe: **de qual obra, de quem, em que status, com que urgência** — sem nunca clicar.
