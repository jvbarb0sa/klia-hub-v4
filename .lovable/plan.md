## Problema

`MiniGantt` (interno) e `ClientMiniGantt` (cliente) usam o mesmo padrão quebrado: o nome da obra é renderizado em `position: absolute` por cima da barra, alinhado ao `left` do início da timeline, com `truncate max-w-[120px]`.

Resultado prático:
- obras de duração curta têm barra com 3-5% de largura, mas o label tenta ocupar 120px → texto sobreposto à próxima linha, sobre o marcador "Hoje" ou cortado pelo container;
- obras com nome longo ("Reforma elétrica subestação X — fase 2") ficam ilegíveis, viram "Reforma elétric…" mesmo quando a barra é larga;
- quem está no Dashboard / Resumo só consegue ler o nome se passar o mouse — em mobile não existe hover.

## Solução: lista de duas colunas

Trocar o layout "label flutuando sobre a barra" por uma **linha em duas colunas**:

```text
┌──────────────────────────────┬────────────────────────────────────────┐
│  Nome da obra (truncate)     │  ▓▓▓▓▓░░░░░░░░░░  (gantt bar)          │
│  micro: 62% · 12d             │                                        │
└──────────────────────────────┴────────────────────────────────────────┘
```

- Coluna esquerda fixa (`w-[200px]` desktop, `w-[140px]` mobile), conteúdo em duas linhas: nome (truncate + tooltip se overflow) e micro-linha com `progress` + prazo via `formatDeadlineLabel` (fonte única já existente).
- Coluna direita: trilho gantt ocupando o espaço restante, comportamento e cores atuais preservados. Marcador "Hoje" passa a viver apenas dentro da coluna do trilho (não atravessa o nome).
- Tooltip da barra mantida para detalhes (datas exatas, status).
- Nada de stepper — não cabe a gantt; nada de labels acumulados abaixo das barras (gera duas alturas de leitura e quebra densidade Anti-AI).

Resultado: nome sempre legível, barra sempre proporcional ao tempo, sem sobreposição.

## Arquivos

- `src/components/dashboard/MiniGantt.tsx` — reescrever layout interno (rota `/internal/...`).
- `src/components/clients/ClientMiniGantt.tsx` — reescrever idêntico (rota `/client/...`, vocabulário cliente via `computeDeadline(...).clientLabel`).
- Reuso obrigatório de `computeDeadline` (`src/lib/projectDeadline.ts`) — não duplicar `differenceInDays`.

## Detalhes técnicos

- Estrutura: `grid grid-cols-[140px_1fr] md:grid-cols-[200px_1fr] gap-3 items-center`.
- Linha do nome: `truncate` + `Tooltip` ativado por hover/focus para revelar nome completo (acessível por teclado).
- Trilho: `relative h-3 rounded-sm border`. Largura da barra interna = `widthPct` calculado sobre a largura do trilho (coluna direita), não mais sobre o container total — isso conserva proporção temporal.
- Marcador "Hoje": linha vertical absoluta dentro do trilho, com `pointer-events-none`.
- Mobile: na ordem `(name) / (bar)` na mesma linha mesmo em 360px (coluna 140px + 1fr cabe). Sem stack vertical adicional.
- Altura por linha: 28px desktop, 32px mobile (alvo tocável continua respeitado pelo `<Link>` cobrindo a linha toda).
- Preservar status colors atuais (overdue → destructive, risk → destructive/15, ok → primary). Sem novos tokens.

## Aceite

1. Nome nunca aparece truncado em < 12 caracteres visíveis em obras com timeline curta.
2. Marcador "Hoje" nunca cruza o nome.
3. Tooltip da barra continua entregando datas/percentual.
4. Cliente recebe `clientLabel` (sem "Atrasado" cru).
5. Funciona em 360px sem scroll-X.
