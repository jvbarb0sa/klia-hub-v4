## Problema

Hoje todo loading do app cai num skeleton que pode ficar visível indefinidamente: se a query trava (rede, RLS, edge function lenta) o usuário olha pulse infinito e não tem nem feedback nem ação. Não há prazo máximo, não há mensagem se demorar, e cada tela faz `if (loading) return <PageSkeleton/>` sem fallback.

## Solução

Introduzir um envelope único de carregamento — `LoadingState` — que substitui as chamadas diretas a `PageSkeleton` e injeta três fases automáticas:

1. **0 → 4s:** skeleton normal (o `PageSkeleton` atual, intacto).
2. **4s → 12s:** mantém o skeleton e adiciona uma linha discreta no topo: "Ainda carregando…" com um spinner pequeno. Sem alarmar, só sinaliza que o app continua vivo.
3. **>12s:** substitui o skeleton por um fallback sóbrio (Card único): título "Está demorando mais que o normal", linha de apoio e um botão **Tentar novamente** + botão secundário **Recarregar página**. Sem ícones grandes, sem ilustração — densidade Anti-AI.

Thresholds em constantes (`HINT_MS = 4000`, `TIMEOUT_MS = 12000`) ajustáveis por prop.

## Arquivos

- **Novo:** `src/components/loading/LoadingState.tsx` — componente envelope; recebe `variant` (passa para `PageSkeleton`), `onRetry?`, `audience?: 'internal' | 'client'`, `hintMs?`, `timeoutMs?`.
- **Novo:** `src/hooks/useLoadingPhase.ts` — hook puro que retorna `'skeleton' | 'hint' | 'timeout'` com base em dois `setTimeout`. Pausa quando aba está hidden (`document.visibilityState`) para não disparar timeout em tela escondida.
- **Editar:** `src/components/PageSkeleton.tsx` — apenas exportar tipo `PageSkeletonVariant` para reuso. Sem mudança visual.
- **Migrar consumidores:** trocar `<PageSkeleton variant="X" />` por `<LoadingState variant="X" onRetry={refetch} />` em:
  - `src/components/DataProvider.tsx` (boot global, audience interno)
  - `src/pages/internal/InternalProjectFinancial.tsx`
  - `src/pages/client/ClientTimeline.tsx`
  - `src/pages/client/ClientTickets.tsx`
  - `src/pages/client/ClientTeam.tsx`
  - `src/pages/client/ClientProjects.tsx`
  - `src/pages/client/ClientDocuments.tsx`
  - `src/pages/client/ClientProfile.tsx`
  - `src/pages/client/ClientProjectDetail.tsx`
  - `src/pages/client/ClientDashboard.tsx` (verificar uso do `DashboardSkeleton` — se houver fluxo idêntico, envolver)
  Para telas `/client/*`, `audience="client"` (vocabulário suavizado).

## Vocabulário

- **Interno:** "Ainda carregando os dados…" / "Está demorando mais que o normal." / "Tentar novamente" / "Recarregar página".
- **Cliente (`/client/*`):** "Ainda buscando informações…" / "Está demorando um pouco mais que o normal." / "Tentar novamente" / "Recarregar". Nada de "erro", "falha", "timeout" — atende a regra do Clarity Layer (reduzir incerteza sem assustar).

## Detalhes técnicos

- Hook usa um único `useEffect` com dois `setTimeout` registrados; cleanup obrigatório no unmount.
- `onRetry` opcional: quando ausente, fallback mostra apenas "Recarregar página" (`window.location.reload()`).
- Quando `document.visibilityState === 'hidden'`, pausar timers e retomar no `visibilitychange` para não inflar tempo em abas ocultas.
- Sem dependência nova: usa `lucide-react` (Loader2 spin), `Card`, `Button` já existentes.
- A11y: fallback recebe `role="status"` + `aria-live="polite"` para leitores de tela; spinner com `aria-label`.
- Mantém o `PageSkeleton` atual como única fonte de visual do skeleton; não duplica markup.
- `DashboardSkeleton.tsx` (cliente) permanece — apenas envolvido via `LoadingState` no consumidor, sem mexer no interno do componente.

## Aceite

1. Após 4s, surge linha discreta "Ainda carregando…" acima do skeleton em qualquer página migrada.
2. Após 12s, skeleton some e aparece fallback com botão **Tentar novamente** funcional (refaz a query) + **Recarregar**.
3. Em `/client/*`, textos usam vocabulário suavizado.
4. Tab oculta não dispara timeout: ao voltar para a aba, o cronômetro continua de onde parou.
5. Nenhuma regressão visual quando o carregamento conclui em <4s — só o skeleton padrão é mostrado.
6. Nenhum consumer ainda referencia `PageSkeleton` diretamente fora do `LoadingState` (exceto o próprio envelope).
