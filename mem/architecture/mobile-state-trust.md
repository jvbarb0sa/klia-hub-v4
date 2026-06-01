---
name: Mobile State Architecture — Offline, Latency, Trust
description: Contrato mobile KLIA HUB para estados de carregamento, salvamento, falha, retry, offline, upload, fila e confirmação — protege a confiança do usuário sob rede instável
type: feature
---

# Mobile State Architecture — `/client/*` (<768px)

Mobile é instável por natureza: rede oscila, uploads falham, respostas
atrasam, usuário sai da tela no meio de uma ação. **Confiança é função
de estado visível.** O usuário precisa saber que o sistema entendeu
sua ação, mesmo quando a rede ou o backend estão lentos.

Aplica em conjunto com mobile-empty-loading-error-states,
mobile-spatial-choreography, mobile-overlays-contract,
mobile-perceptual-hierarchy, mobile-thumb-ergonomics e
mobile-directive-kl-control. Em conflito sobre **feedback de ação**,
esta regra prevalece.

---

## 1. Os 11 estados canônicos

Toda ação mobile transita por um subconjunto destes estados. Use os
**mesmos nomes** em código, UI e logs:

| Estado | Quando | Visível como |
|---|---|---|
| `idle` | nada acontecendo | UI padrão |
| `loading` | buscando dado inicial | skeleton estrutural ou spinner inline |
| `saving` | ação em andamento (POST/PATCH) | botão com `Loader2` + label "Salvando…" |
| `sent` | enviado ao servidor, aguarda confirmação | check 16px + label "Enviado" (transitório, 800ms) |
| `confirmed` | servidor confirmou | toast curto 2.5s "Pronto" + UI atualizada |
| `failed` | erro recuperável | inline error + botão "Tentar de novo" |
| `retrying` | retry automático em curso | spinner inline + "Tentando de novo (2/3)…" |
| `offline` | sem conexão detectada | banner persistente + ação enfileirada |
| `syncing` | reconectou, processando fila | banner "Sincronizando…" + lista atualizando |
| `pending` (queued) | enfileirada para envio | chip `text-muted-foreground` "Pendente" no item |
| `failed_permanent` | retry esgotado, exige usuário | Dialog com motivo + ações (Tentar de novo / Descartar) |

Regras:

- Toda ação **sempre** termina em `confirmed` ou `failed_permanent`.
  Nunca em `saving` por mais de 30s sem transição.
- `sent` é **otimista local** (acknowledge do client), não substitui
  `confirmed` (acknowledge do server).
- `failed` recuperável é a regra; `failed_permanent` é exceção (3
  tentativas falharam ou erro 4xx semântico).

---

## 2. Otimismo com rede instável

Operações de **escrita** seguem padrão otimista com reconciliação:

1. **UI atualiza imediatamente** (estado local muda para refletir ação).
2. **Estado `sent`** marca o item como pendente de confirmação (chip
   discreto "Enviando…" ou opacity 70%).
3. **Mutation** envia ao servidor (React Query `useMutation` +
   `onMutate` otimista).
4. **Sucesso → `confirmed`:** estado limpa, toast 2.5s, UI estabiliza.
5. **Falha → `failed`:** rollback do estado otimista, inline error com
   retry, item volta ao estado anterior.

Esse padrão **deve** ser usado em: aprovar/recusar, criar chamado,
enviar mensagem, marcar como lido, salvar configuração, anexar arquivo.

**Não** usar otimismo em: pagamento, assinatura digital, ação
irreversível sem undo, qualquer ação que dispara side effect externo.
Estas usam padrão **bloqueante** (botão `saving` → resposta real).

---

## 3. Aprovações — confiança absoluta

A decisão de aprovação **nunca pode ficar ambígua**.

Fluxo:

1. Usuário toca "Aprovar" (sticky bottom).
2. Dialog de confirmação ("Aprovar esta solicitação?") com botão
   `Confirmar`.
3. Toque em Confirmar → Dialog fecha; sticky bottom mostra estado
   `saving` (label "Registrando decisão…", spinner inline).
4. Servidor responde:
   - **Sucesso:** sticky bottom vira chip verde "Decisão registrada
     ✓" por 1.5s; tela transiciona para detalhe com status atualizado;
     toast "Aprovação registrada".
   - **Falha:** Dialog `failed_permanent` com:
     - Título: "Não conseguimos registrar"
     - Texto: "Sua decisão **não** foi enviada. Tente de novo."
     - Botões: "Tentar de novo" (primary) / "Voltar" (outline).
5. **Se o app fechar entre passos 3 e 4:** ao reabrir, a tela mostra
   estado `pending` ("Tentando registrar sua decisão…") e retry
   automático. Se rede off, fica em `offline` com fila.

Veto:

- Toast como única confirmação (pode passar despercebido).
- "Aprovado" exibido sem `confirmed` real do servidor.
- Botão Aprovar disabled sem feedback (mudo).
- Dialog de confirmação após o toque ter chegado ao servidor (confunde).

---

## 4. Chamados — criação e ciclo

### Criar chamado

1. Usuário preenche e toca "Abrir chamado" (sticky bottom).
2. Botão vira `saving` com "Abrindo chamado…".
3. Sucesso → tela transiciona para `/client/tickets/:id` com chamado
   já visível e chip "Aberto agora"; toast "Chamado aberto" com
   "Desfazer" (5s).
4. Falha → inline error acima do botão: "Não conseguimos abrir. Sua
   descrição foi mantida." Botão volta a "Abrir chamado". **Nunca**
   perder o que foi digitado.

Em offline: chamado vai pra fila (`pending`), aparece na lista com
chip "Pendente · Enviando ao reconectar"; ao reconectar entra em
`syncing` e depois `confirmed`.

### Mensagem no chamado

Padrão Messenger/iMessage:

| Estado da mensagem | Sinal visual |
|---|---|
| `sending` (otimista local) | bolha com opacity 60% + spinner 12px abaixo |
| `sent` (servidor recebeu) | chip "Enviado" pequeno embaixo, 12/500 muted |
| `delivered` (entregue) | "Entregue" |
| `read` (lido pelo outro lado) | "Visto às HH:MM" |
| `failed` | bolha com `text-destructive` border-l hairline + ícone `AlertCircle` 14px + "Toque para tentar de novo" |

Toque em mensagem `failed` reenvia (retry manual). 3 falhas
consecutivas → toast persistente "Sem conexão com o servidor" + chip
`offline` no header do chamado.

---

## 5. Documentos / Anexos — upload

### Upload em progresso

- Cada arquivo em upload vira **linha persistente** na lista de
  documentos (ou abaixo do input no chamado) com:
  - Ícone do tipo de arquivo 20px
  - Nome do arquivo (line-clamp-1)
  - Linear progress bar 2px abaixo (% real, não fake)
  - Label "Enviando · 42%" (12/500 muted)
  - Botão `X` ghost 16px à direita (cancelar upload)

### Estados de upload

| Estado | Visual |
|---|---|
| `queued` | chip "Aguardando…" sem barra |
| `uploading` | barra de progresso + % real |
| `processing` | barra cheia + label "Processando…" (servidor recebeu, ainda salvando) |
| `done` | linha vira documento normal; toast "Anexado" |
| `failed` (recuperável) | barra vermelha + label "Falhou · Tentar de novo" (botão inline) |
| `failed_permanent` | Dialog explicando (ex.: arquivo grande demais, formato inválido) |
| `cancelled` | linha some imediatamente |

### Regras

- Arquivo **fica visível durante todo o upload** — usuário não sai e
  volta sem saber se foi.
- Retry mantém posição na fila e nome do arquivo.
- Em offline: arquivo vai pra fila local; ao reconectar, sobe
  automaticamente em `syncing`.
- Upload **nunca** bloqueia a UI; usuário pode continuar usando outras
  telas. Banner global "1 upload em andamento" no rodapé acima da
  bottom nav, com tap para ir até o local.
- Cancelar upload **>50%** → Dialog de confirmação ("Cancelar? O envio
  está quase pronto.").

---

## 6. Offline — detecção, banner, fila

### Detecção

- `navigator.onLine` + ping leve a `/api/health` a cada 30s quando
  suspeito (timeout ou falha recente).
- Capacitor: ouvir `Network.addListener('networkStatusChange')`.
- Mudança offline → online dispara `syncing`.

### Banner offline

- Posição: topo da `<main>`, abaixo do header, full-width.
- Altura compacta `h-9`.
- Background `bg-muted`, hairline border bottom, texto `text-muted-foreground`.
- Conteúdo: ícone `WifiOff` 14px + "Sem conexão · Suas ações serão
  enviadas quando voltar".
- **Persistente** enquanto offline; some ao reconectar.
- Não é toast (não desaparece sozinho); não é Dialog (não bloqueia).

### Fila de ações offline

- Toda mutation otimista vai para fila local (IndexedDB ou
  React Query persister) com:
  - timestamp
  - tipo de ação
  - payload
  - tentativas (0)
  - estado (`pending` / `syncing` / `failed`)
- Itens da fila aparecem na UI com chip `pending` "Pendente · Envia
  ao reconectar".
- Ao reconectar:
  - Banner muda para "Sincronizando…" por até 5s.
  - Itens processam em ordem (FIFO).
  - Sucesso individual → chip some; toast agregado ao final ("X ações
    sincronizadas").
  - Falha individual → vira `failed_permanent` com Dialog ao tentar
    abrir o item, ou notificação local.

### Veto

- Bloquear UI inteira em offline (não permitir nada).
- Permitir ação sem feedback de que está em fila.
- Perder fila ao fechar app (precisa persistir local).
- Mostrar toast "offline" toda hora (use banner, 1 vez).

---

## 7. Loading inicial vs refetch

- **Loading inicial** (primeira visita à rota, sem cache): skeleton
  estrutural fiel à tela (mobile-empty-loading-error-states §loading).
- **Refetch silencioso** (cache válido, atualizando em background):
  manter UI; mostrar `RefreshCw` 14px girando no header por ≤2s; sem
  skeleton, sem layout shift.
- **Refetch após pull-to-refresh:** spinner discreto no topo da lista
  durante o pull, feedback haptic leve ao soltar.
- **Refetch >3s:** mostrar toast leve "Atualizando…" e, se passar
  10s, oferecer "Cancelar".

### Latência percebida

- Ação local <100ms: sem feedback de loading (instantâneo).
- 100–300ms: spinner inline no botão.
- 300ms–2s: spinner + label "Salvando…".
- 2s–10s: spinner + label + barra de progresso indeterminada se
  possível.
- >10s: oferecer cancelar ou explicar ("Demorando mais que o normal…").

---

## 8. Erros — taxonomia e tratamento

| Tipo | Origem | UI |
|---|---|---|
| Network (timeout, offline) | rede | inline error "Sem conexão" + retry; banner offline se persistir |
| 4xx semântico (400, 422) | validação | inline error abaixo do campo, copy específico ("Descrição obrigatória") |
| 401 / 403 | autenticação / permissão | redirect login (401) ou Dialog "Acesso restrito · Abrir chamado" (403) |
| 404 | recurso não existe | tela com `mobile-empty-loading-error-states §error`, copy "Não encontramos isso" |
| 409 (conflito) | versão stale | Dialog "Atualizou em outro lugar · Recarregar" |
| 5xx server | servidor | inline error "Nosso erro · Tente de novo" + auto-retry 1x |
| desconhecido | catch-all | "Algo deu errado · Tente de novo" |

Regras:

- **Nenhum código técnico em UI** (sem "Error 503", sem "TypeError").
- **Sempre** oferecer próxima ação (Tentar de novo / Voltar / Abrir
  chamado).
- Logs técnicos completos vão para console + Sentry (não UI).
- Erros 4xx semânticos **nunca** retry automático (usuário precisa
  corrigir).

---

## 9. Retry policy

- **Mutations idempotentes** (atualizar, marcar lido): retry automático
  3x com backoff exponencial (1s, 2s, 4s).
- **Mutations não-idempotentes** (criar chamado, enviar mensagem):
  retry só **manual** (botão "Tentar de novo"). Nunca duplicar criação.
- **Queries**: retry automático 2x com backoff. Após falha, mostrar
  estado de erro com botão "Tentar de novo" manual.
- **Uploads**: retry automático 2x; depois manual.

Idempotência server-side: gerar `client_request_id` (UUID) e enviar no
header `Idempotency-Key`. Server deduplica.

---

## 10. Confirmação visível — princípios

1. **Toda ação tem feedback dentro de 100ms** (mínimo: `active:` state).
2. **Toda ação tem confirmação de servidor** (`confirmed` explícito).
3. **Confirmação é dupla camada**: UI mudou (estado novo visível) +
   toast/chip transitório.
4. **Nunca confiar só em toast** para ações importantes (toast some;
   estado persiste).
5. **Estado pendente é visível na entidade**, não escondido em log
   global.
6. **Reabrir app retorna ao último estado conhecido** (persistir fila
   + cache).

---

## 11. Bibliotecas e padrões

- **React Query**: `useMutation` com `onMutate` (otimista),
  `onError` (rollback), `onSuccess` (confirma), `retry` configurado.
- **Persistência**: `@tanstack/query-async-storage-persister` para
  cache; IndexedDB (via `idb-keyval`) para fila de mutations offline.
- **Network status**: `navigator.onLine` no web; `@capacitor/network`
  em native.
- **Toasts**: `sonner` (já no projeto).
- **Upload**: `XMLHttpRequest` (necessário pra progresso real;
  `fetch` não suporta progresso de upload nativamente).

Conforme `mem://architecture/state-management/persistence-layer`,
otimismo já é padrão em chat e custos. Esta regra **estende** o padrão
para todo o portal cliente mobile.

---

## 12. Checklist de PR (estados)

- [ ] Toda mutation tem `saving` visível dentro de 100ms
- [ ] Toda mutation termina em `confirmed` ou `failed_permanent`
- [ ] Otimismo aplicado onde apropriado, com rollback em erro
- [ ] Aprovações: Dialog de confirmação + estado `saving` no sticky bottom + Dialog em falha
- [ ] Chamados: criação não perde input em falha; mensagens com `sending/sent/delivered/read/failed`
- [ ] Upload visível em linha persistente com % real + cancelar
- [ ] Banner `offline` persistente; banner `syncing` ao reconectar
- [ ] Fila offline persistida (sobrevive a fechamento)
- [ ] Chip `pending` em itens enfileirados
- [ ] Retry automático apenas em idempotentes; `Idempotency-Key` em criações
- [ ] Nenhum código técnico em UI; copy humano com próxima ação
- [ ] Loading inicial = skeleton estrutural; refetch = silencioso
- [ ] Toast nunca é o único feedback de ação importante
- [ ] Reabrir app restaura último estado conhecido

Falhou 1 → não aprovado.
