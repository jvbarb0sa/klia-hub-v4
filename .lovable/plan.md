## Status atual

A Fase 1 que você descreveu já foi executada no loop anterior. Vou listar o que está em código hoje contra a sua checklist, marcar o que cumpre, e propor 3 ajustes finos de polimento para garantir os 7/10 antes de partir para Fase 2.

---

## Auditoria da checklist contra o código atual

### Month (`MonthView.tsx`)
- ✅ Dias fora do mês escurecidos — `bg-muted/60 dark:bg-muted/25` (era `/30` `/10`)
- ✅ Número de dias fora reduzido — `text-foreground/45` (sem peso)
- ✅ Dia atual destacado — `bg-primary/[0.06]` + barra vermelha à esquerda + chip primário no número
- ✅ Contraste mês atual × adjacentes — `bg-card` vs `bg-muted/60`, grade `/60`
- ⚠ Eventos fora do mês ainda usam o mesmo `EventBlock` cheio (não dessaturado). É a única ação da Month que não foi atacada.

### Week (`WeekView.tsx`)
- ✅ Coluna do dia atual destacada — `bg-primary/[0.035]` + header `bg-primary/[0.06]`
- ✅ Grid mais visível — linhas hora `/45`, meia-hora `/25`, divisores de coluna `/50–/60`
- ✅ Horários legíveis — `font-semibold text-muted-foreground/70` (era `/45`)

### List (`AgendaListView.tsx`)
- ✅ Espaçamento — container 1280px, padding 32, gap 24, py-5 por dia
- ✅ Alinhamento — grid `[160px_1fr_120px]`, data sticky à esquerda, sumário à direita
- ✅ Hierarquia — número 32px tabular, evento em card denso com badge de tipo

---

## Polimento (3 ajustes para fechar a Fase 1 em 7/10)

### 1. Month — dessaturar eventos fora do mês (`MonthView.tsx`)
Atualmente o pill do evento mantém peso total mesmo em dias `!inMonth`. Adicionar `opacity-50 saturate-50` no botão do evento quando `!inMonth`. Resolve o último item da checklist do Month sem mexer no `EventBlock`.

### 2. Week — header "HOJE" assina onde está (`WeekView.tsx`)
Hoje o header do dia atual só muda fundo/cor. Adicionar abaixo do número, quando `isToday(day)`, uma label de 9px uppercase `HOJE` em `text-primary tracking-wider`. Reforça a coluna sem inflar.

### 3. List — divider e ritmo entre dias (`AgendaListView.tsx`)
A primeira section não tem `border-t`. Trocar por padrão `border-b border-border` em todas e remover o `gi > 0 && border-t` — fica um ritmo previsível, sem o "primeiro dia colado no topo do card".

---

## Arquivos

```
src/components/agenda/MonthView.tsx        — dessaturar evento !inMonth
src/components/agenda/WeekView.tsx         — label HOJE no header
src/components/agenda/AgendaListView.tsx   — divider uniforme
```

Sem migration. Sem mudança de arquitetura. Três deltas pequenos.

---

## Rubrica

- **Subtração**: nenhum elemento novo decorativo, só ajuste de peso. ✓
- **Anti-AI**: label `HOJE` é 9px, não chip; nada de glow. ✓
- **Hierarquia**: Month fecha o último item da sua lista (eventos fora do mês), Week ganha assinatura textual do hoje, List fica com ritmo previsível. ✓
- **DS tokens**: opacity/saturate utilitários Tailwind, `text-primary`, `border-border`. ✓

Depois disso a base está em 7/10 conforme sua meta. Se quiser, posso já planejar Fase 2 (densidade de eventos por categoria, mini-mapa do mês na semana, conflitos visíveis na Month).
