## Problema

No Portal do Cliente, as etapas das obras hoje aparecem como **segmentos horizontais finos com label embaixo** (`StageSegments` no card hero e mini-progress no card compacto). Com 5–8 etapas, os nomes ficam truncados (`...`) e a leitura vira ruído visual — o cliente não consegue identificar nem em qual etapa a obra está, nem qual vem depois.

## Solução

Substituir a "fileira de barras" por uma **narrativa de duas linhas**:

1. **Etapa atual** em destaque — nome completo, indicador "Em andamento", micro-progresso textual (ex.: `3 de 7`).
2. **Próxima etapa** logo abaixo, em tom secundário — nome completo, prefixo "Em seguida".
3. **Link "Ver cronograma completo"** que leva ao detalhe da obra (onde já existe a lista de etapas com checklist).

O **anel de progresso** (ProgressRing) e o **contador `X/N`** permanecem — eles dão a noção de totalidade que a barra dava, sem precisar truncar nomes.

## Escopo (somente UI, sem mudança de regra de negócio)

### `src/components/client-dashboard/DashboardProjectSpotlight.tsx`

- **Remover** o componente `StageSegments` (fileira horizontal de 10px com labels truncados embaixo).
- **Adicionar** novo bloco `StageNarrative` dentro do `SpotlightCard`, com:
  - Linha 1: ponto pulsante primary + "Em andamento" (micro) + nome completo da `currentStage` (texto grande, sem truncar) + contador `etapa X de N` em tabular-nums à direita.
  - Linha 2: ponto cinza (border) + "Em seguida" (micro) + nome completo da `nextStage`, em `text-muted-foreground`. Se não houver próxima, mostrar "Última etapa".
  - Link textual "Ver cronograma completo →" alinhado ao final, levando a `/client/projects/{id}` (mesmo destino do chevron do header).
- Tratar estados de borda:
  - Sem etapa ativa mas com pendentes → linha 1 = "Próxima etapa" com `nextStage`, linha 2 oculta.
  - Obra concluída (100%) → bloco único "Todas as etapas concluídas" com check.
  - Etapa bloqueada → linha 1 troca rótulo para "Bloqueada" em destructive (sem cor decorativa, só o texto).

- **CompactProjectCard**: remover a fileira `flex gap-[2px]` de mini-barras (linhas 259–277). Manter o rodapé já existente "Em andamento / Próxima: {nome}" (linhas 278–286), que já é a narrativa pedida em escala compacta. O `progress%` no header e o `daysLeft` continuam.

### Outros pontos a verificar

- `DashboardHeroCard.tsx` e `ClientProjectDetail.tsx` **não** usam `StageSegments` — `ClientProjectDetail` já tem a lista vertical de etapas com checklist, então o link "Ver cronograma completo" cai justamente lá.
- Nenhuma mudança em store, tipos, queries, ou em telas do portal interno.

## Regras visuais (cumprindo Anti-AI UI e Mobile Directive)

- Sem novos gradientes, pills coloridos, ou ícones decorativos extras.
- Tipografia já existente (`t-micro`, `t-body-lg`, tabular-nums); só reorganização.
- Dots de 6px (atual / próxima) substituem barras; raio 6px mantido nos containers.
- Mobile: linhas empilham naturalmente, sem scroll-X, target do link ≥44pt via `py-2`.

## Diagrama

```text
┌─────────────────────────────────────────────────────────┐
│  Residencial Atlântico                       ◯  ◷ 64  │  ← ring + 3/7
│  ● Fundação                                    3/7      │
├─────────────────────────────────────────────────────────┤
│  ● Em andamento   Estrutura do 2º pavimento   3 de 7   │
│  ○ Em seguida     Alvenaria e vedações                  │
│                              Ver cronograma completo →  │
├─────────────────────────────────────────────────────────┤
│  Insight operacional                  ⏱ 42d restantes  │
└─────────────────────────────────────────────────────────┘
```

## Critérios de aceite

1. Card hero do dashboard não tem mais fileira de barras com nomes truncados.
2. Etapa atual aparece com nome completo, em destaque, com contador `X de N`.
3. Próxima etapa aparece logo abaixo, em tom secundário, com nome completo.
4. Link "Ver cronograma completo" navega para `/client/projects/{id}`.
5. Card compacto perde a mini-fileira de barras; mantém "Em andamento / Próxima: nome".
6. Em mobile ≤360px, nenhum nome de etapa é truncado nem causa scroll horizontal.
7. Obras concluídas mostram "Todas as etapas concluídas"; etapa bloqueada mostra rótulo "Bloqueada" sem cor decorativa.

Posso implementar?
