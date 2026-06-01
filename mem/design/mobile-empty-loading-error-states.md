---
name: Mobile Empty / Loading / Error States
description: Contrato para estados vazios, de carregamento e de erro no mobile do KL Control. Define anatomia, copy, skeletons e tratamento de sem-permissão / sem-internet / sem-resultado. Vale para todo /client/* em mobile (<768px). Complementa Mobile Card Density e Mobile Typography.
type: design
---

# Estados — empty / loading / error (mobile)

Estados não são preenchimento de tela. Cada um protege a confiança do usuário num momento específico.

## 1. Empty state

### Anatomia (única permitida em mobile)

```
┌────────────────────────────┐
│ [icon 20px lucide]         │
│ Título 14px/600 — 1 linha  │
│ Texto 12px/500 muted — 0-1 │
│ [CTA ghost inline]         │   ← opcional, só se há próxima ação
└────────────────────────────┘
```

- Container: `flex flex-col items-start gap-2 px-4 py-6` (alinhamento **esquerda**, não centro — parece mais maduro e operacional)
- Ícone: 20px, `text-muted-foreground`, lucide stroke
- Título: 14px `font-semibold text-foreground`, 1 linha
- Texto: 12px `font-medium text-muted-foreground`, máx 1 linha (≤ 70 chars)
- CTA: `Button variant="ghost" size="sm"` inline, só se aplicável

### Vetos
- Ilustração SVG, emoji grande, ícone ≥ 24px
- Centralizar vertical na tela (`min-h-[60vh]`) — empty mobile fica no fluxo, não rouba viewport
- Parágrafo de 2+ linhas
- Card grande wrapper do empty
- Animação de entrada (fade-in default do React Query basta)
- CTA primário laranja em empty state — sempre ghost
- Repetir o nome da tela no título do empty

### Copy por contexto (referência canônica)

| Tela | Título | Texto | CTA |
|---|---|---|---|
| Aprovações (pendentes vazio) | Nada esperando por você | Aprovações pendentes aparecem aqui assim que forem solicitadas. | — |
| Aprovações (filtro sem resultado) | Nada nesse filtro | Tente "Pendentes" ou limpe os filtros. | Limpar filtros |
| Chamados (lista vazia) | Nenhum chamado aberto | Use chamados para registrar dúvidas e solicitações com rastreio. | Abrir chamado |
| Chamados (filtro vazio) | Sem chamados nesse filtro | Mude o filtro ou abra um novo chamado. | Abrir chamado |
| Documentos (vazio) | Sem documentos por aqui | Quando a KL compartilhar arquivos, eles ficam disponíveis aqui. | — |
| Documentos (filtro vazio) | Nada nesse tipo | Tente outro tipo ou limpe o filtro. | Limpar filtro |
| Atualizações (vazio) | Sem atualizações ainda | Novidades da obra aparecem aqui em ordem cronológica. | — |
| Obras (vazio) | Nenhuma obra ativa | Quando uma nova obra for vinculada, ela aparece aqui. | — |
| Equipe (vazio) | Equipe ainda não definida | Os contatos da sua obra aparecem aqui em breve. | — |
| Resumo (sem obra ativa) | Tudo calmo por aqui | Você ainda não tem obras ativas. Acesse documentos e histórico pelo menu. | Ver documentos |
| Busca (sem resultado) | Sem resultados para "{termo}" | Tente outra palavra ou remova filtros. | Limpar busca |

**Regra de tom:** afirmativo, sem desculpa ("Desculpe, nada aqui"), sem festividade ("🎉 Tudo certo!"), sem ansiedade.

## 2. Loading state

### Regra mestra

Skeleton **espelha a estrutura real da tela**, com o mesmo shape, radius (6px) e altura aproximada do conteúdo final. Nunca spinner solto em viewport.

### Tipos

| Contexto | Loader |
|---|---|
| Tela inteira (primeira carga) | Skeleton com 1 header compacto + 3–6 cards/linhas no shape final |
| Lista/feed paginada | Skeleton de 2–3 linhas no fim da lista (não substitui a lista existente) |
| Ação dentro de botão (aprovar, enviar) | Spinner inline 14px à esquerda do label + label muda para "Enviando…" |
| Refetch silencioso (background) | Sem indicador visual; dados atuais permanecem (React Query default) |
| Dialog/modal carregando dados | Skeleton dentro do dialog, dimensões fixas (não pular tamanho) |
| Upload/processamento longo | Barra de progresso linear `h-1` no topo do card relevante |

### Anatomia skeleton

- Cor: `bg-muted` ou `bg-accent/40`
- Animação: `animate-pulse` (1.4s loop) — já em [Mobile Animation Rules](mem://design/mobile-animation-rules)
- Radius: 6px (mesmo do card final)
- Altura: igual ao shape final ±4px
- **Nunca** shimmer gradient diagonal (cara de IA)
- **Nunca** skeleton para conteúdo que aparece em <200ms (causa flicker)

### Vetos
- Spinner centralizado em viewport vazia ("Carregando…")
- Texto "Carregando…" como único conteúdo
- Skeleton com shape que não corresponde ao resultado (gera shift de layout)
- Loader sobrepondo conteúdo já visível (refetch deve ser silencioso)

## 3. Error state

### Anatomia

```
┌────────────────────────────┐
│ [icon AlertTriangle 20px]  │   text-status-warning ou text-status-risk
│ Título 14px/600 — o que    │
│ aconteceu (1 linha)        │
│ Texto 12px/500 muted —     │
│ o que fazer agora (1-2)    │
│ [CTA outline: Tentar de    │
│  novo / Recarregar]        │
└────────────────────────────┘
```

### Princípios

- **Diga o que aconteceu**, não o código técnico. Mensagens cruas do servidor (HTTP 500, JSON) ficam só em `console.error` para diagnóstico, nunca na UI.
- **Sempre ofereça próxima ação:** retry, voltar, contato.
- Tom calmo, direto, sem culpar o usuário ou o sistema.
- Erro em **ação** (ex: aprovar falhou) → toast inline com retry, não tela cheia.
- Erro em **carregamento de tela** → card de erro no fluxo, lista parcial preservada quando possível.

### Copy por contexto

| Contexto | Título | Texto | CTA |
|---|---|---|---|
| Falha ao carregar dados (genérico) | Não conseguimos carregar | Verifique sua conexão e tente novamente. | Tentar de novo |
| Sem conexão | Sem internet | Sua conexão caiu. Quando voltar, atualizamos para você. | Tentar de novo |
| Servidor fora | Estamos com instabilidade | Já fomos avisados. Tente em alguns minutos. | Tentar de novo |
| Sem permissão | Acesso restrito | Você não tem permissão para ver isso. Fale com a KL se precisa de acesso. | Abrir chamado |
| Não encontrado (404) | Não encontramos isso | O item pode ter sido removido ou movido. | Voltar |
| Timeout em ação | Demorou demais | A ação não foi concluída. Tente de novo. | Tentar de novo |
| Validação de formulário | (inline no campo) | Mensagem curta no campo, `text-status-risk` 11px | — |

**Veto:** "Erro inesperado", "Algo deu errado", "Oops!", emoji em erro.

## 4. Estados de busca / filtro

- **Busca sem resultado**: tratar como empty state com copy específica ("Sem resultados para '{termo}'") + CTA "Limpar busca".
- **Filtro sem resultado**: empty state com copy + CTA "Limpar filtros".
- **Sempre preservar** input/filtro ativo; nunca limpar automaticamente.
- **Estado intermediário** (digitando): debounce 250ms; durante o debounce, mantém resultado anterior, não mostra skeleton.

## 5. Estado "sem permissão"

- Tratar como erro, não como empty. Tom: explicar que existe, mas não está disponível para esse usuário.
- Nunca esconder silenciosamente (gera confusão). Mostrar o card de erro com CTA "Abrir chamado".

## 6. Checklist de revisão (PR mobile)

- [ ] Empty state não tem ilustração, ícone ≤ 20px
- [ ] Empty state alinhado à esquerda, no fluxo (não centralizado em viewport)
- [ ] Texto do empty ≤ 1 linha, sem desculpa, sem festividade
- [ ] Loading usa skeleton com shape do resultado final, não spinner
- [ ] Skeleton só aparece para load > 200ms
- [ ] Refetch silencioso preserva dados visíveis
- [ ] Erro tem título + próxima ação (não código técnico)
- [ ] Erro de ação vira toast com retry, não tela cheia
- [ ] Busca/filtro sem resultado tem CTA "Limpar"
- [ ] Sem permissão exibido explicitamente, não escondido
- [ ] Sem "Oops", "Algo deu errado", emoji em erro