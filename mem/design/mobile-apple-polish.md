---
name: Apple-Level Mobile Polish Contract
description: Checklist final de polimento Apple-level para mobile do KLIA HUB (/client/* <768px) — alinhamento, ritmo, ícones, pressed states, contraste dark, laranja com função
type: design
---

# Apple-Level Mobile Polish Contract — KLIA HUB (/client/* <768px)

Passe final. Não redesenha. Justifica cada pixel. Se algo parece quase certo, ajuste até parecer deliberado. Se algo parece bom mas não tem função, remova.

Aplica-se a todas as rotas `/client/*` em viewports <768px. Desktop não é afetado.

---

## 1. Princípios do polimento

1. **Inevitabilidade.** Cada decisão visual parece a única possível. Nada parece "uma escolha entre várias".
2. **Coesão.** Botões, inputs, cards, ícones e chips parecem do mesmo sistema. Nenhum componente parece importado de outra biblioteca.
3. **Subtração.** Remover sempre antes de adicionar. Borda, sombra, padding e label só ficam se têm função.
4. **Função antes de estilo.** Laranja, peso de fonte, divider, ícone — tudo só existe se carrega informação.
5. **Silêncio visual.** O olho repousa entre elementos. Densidade ≠ ruído.

---

## 2. Grid, alinhamento e ritmo

- **Baseline única:** todos os textos de um mesmo card alinham na primeira letra à esquerda. Sem ícones quebrando a coluna esquerda em alturas diferentes.
- **Gutter mobile fixo:** `px-4` (16px) nas bordas do viewport. Sem `px-3` em algumas telas e `px-5` em outras.
- **Vertical rhythm:** espaçamento entre seções múltiplo de 8 (8, 16, 24, 32). Veto a 14, 18, 22, 30.
- **Cards entre si:** `gap-2` (8px) em listas densas, `gap-3` (12px) em listas respiráveis. Nunca misturar na mesma lista.
- **Tipografia vs ícone:** ícone 16px alinha com texto 14/16; ícone 20px alinha com texto 16/20. Nunca 18px com 14.
- **Optical alignment:** ícones circulares (Avatar, badge round) podem precisar -1px para alinhar opticamente — confiar no olho, não no pixel.
- **Quebras de texto:** títulos de card nunca quebram em 1 palavra órfã. `text-balance` em H1/H2 mobile; `truncate` em listas; `line-clamp-2` em descrições.

---

## 3. Bordas e superfícies

- **Border-radius fixo: 6px.** Nenhuma exceção. Não usar `rounded-lg` (8px), `rounded-xl` (12px), `rounded-2xl`. Pílulas só em chips de status (`rounded-full` permitido).
- **Bordas:** `border` (1px) `border-border`. Veto a `border-2`, `border-l-[3px]+ colorido` (regra core).
- **Divisores:** `border-t border-border/60` para separar linhas dentro de um card. Nunca usar `<Separator />` decorativo sem função.
- **Superfícies:** apenas 3 níveis — `bg-background`, `bg-card`, `bg-muted`. Sem mais. Sem `bg-card/80`, sem `backdrop-blur` decorativo (apenas em sticky bottom CTA — regra mobile-quick-actions).
- **Sem sombras para profundidade** (regra core "Black Haze"). Profundidade vem do contraste de superfície. Sombra permitida APENAS em overlays nativos (Dialog, Sheet) usando o token padrão do shadcn.

---

## 4. Ícones (lucide-react, exclusivo)

- **Tamanhos canônicos:** 14, 16, 20, 24. Nada entre.
- **Stroke uniforme:** todos os ícones em `strokeWidth={2}` (default lucide). Veto a 1.5 em alguns e 2 em outros na mesma tela.
- **Cor por função:**
  - Neutro/contextual: `text-muted-foreground`
  - Ativo/seleção: `text-foreground`
  - Ação primária (raro): `text-primary` (laranja)
  - Destrutivo: `text-destructive`
- **Container ícone:** se em botão `h-9`/`h-10`/`h-11`, usar 16px. Em header back-button (`h-10`), usar 20px. Em bottom-nav (`h-14`), usar 20px com label 11px.
- **Sem ícones decorativos.** Cada ícone responde "o que esta tela/ação faz". Veto a sparkles, star, heart sem função.

---

## 5. Tipografia

- **Família:** Inter (sistema do projeto). Tabular nums via `tabular-nums` em todo número (%, contadores, datas, IDs).
- **Escala mobile:**
  - H1 tela: `text-xl/7 font-semibold` (20/28)
  - H2 seção: `text-base font-semibold` (16/24)
  - Body: `text-sm` (14/20)
  - Meta/label: `text-xs text-muted-foreground` (12/16)
  - Micro: `text-[11px]` apenas em chips/bottom-nav labels
- **Pesos:** 400 (body), 500 (label), 600 (heading). Veto a 700 (bold puro) em mobile.
- **Letter-spacing:** default. Sem `tracking-tight` em body. `tracking-tight` permitido apenas em H1 ≥24.
- **Line-height:** múltiplo natural do tamanho (sm/20, base/24). Nunca apertar abaixo do default em corpo.

---

## 6. Cards

- **Padding:** `p-4` (16px) padrão. `p-3` (12px) em cards de linha densa (chamado item, doc item). Nunca `p-5` ou `p-6` em mobile.
- **Altura mínima:** sem `min-h-[N]` decorativo. Card cresce com conteúdo.
- **Header de card:** título 14/16 semibold + meta 12 muted. Sem ícone grande à esquerda ocupando 40px+ — usar 20px alinhado ao título.
- **Footer de card:** se existir, separado por `border-t border-border/60 pt-3 mt-3`. Apenas para ações ou meta crítica.
- **Stack de meta:** quando 2+ metas, separar com `·` (middle dot) com `text-muted-foreground`. Veto a `|` ou `–`.

---

## 7. CTAs e botões

- **Alturas canônicas:** `h-9` (compact), `h-10` (default), `h-11` (form em mobile — atende 44pt). Veto a `h-12`+ em botões inline.
- **Padding horizontal:** `px-3` (sm), `px-4` (default), `px-5` (lg raro).
- **Variants permitidas:** `default` (primary laranja, raríssimo), `secondary` (neutro escuro/claro), `outline` (border + transparent), `ghost` (sem borda), `destructive` (vermelho semântico).
- **Hierarquia por tela:** ver `mobile-quick-actions` (máx 1 P1, máx 2 P2).
- **Laranja com função:** `bg-primary` só aparece em (1) sticky bottom CTA da ação dominante, (2) indicador de seleção ativa em segmented/tab, (3) chip de pendência operacional. Nunca em link, ícone decorativo, badge de novidade, ou "highlight" estético.
- **Pressed state:** `active:scale-[0.98] active:opacity-90 transition-transform duration-100`. Sem bounce, sem ripple material-design.
- **Focus state:** `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`. Sem outline default azul do browser.
- **Disabled state:** `opacity-50 pointer-events-none`. Nunca esconder.

---

## 8. Header mobile

- **Altura:** `h-12` (48px) + safe-area top via `pt-[env(safe-area-inset-top)]`.
- **Conteúdo:** Back button (ghost, h-10, ícone 20px) + Título centralizado (14 semibold, truncate) + 1 ação opcional à direita (ghost, h-10, ícone 20px).
- **Veto:** subtítulos, breadcrumbs, badges decorativos, gradientes, segmented control dentro do header (vai abaixo).
- **Borda inferior:** `border-b border-border/60` apenas se a tela tiver scroll. Sticky com `bg-background/95 backdrop-blur` apenas se realmente sticky.
- **Sem repetição:** se o título da tela é "Aprovações" e o conteúdo já tem H1 "Aprovações", remove o H1 do conteúdo.

---

## 9. Bottom navigation

- **Altura:** `h-14` (56px) + safe-area bottom via `pb-[env(safe-area-inset-bottom)]`. Total ≥60px.
- **Itens:** 4 a 5 máximo. Ícone 20px + label `text-[11px]`.
- **Ativo:** ícone `text-foreground` (não primário) + label `text-foreground font-medium`. Indicador opcional: barrinha 2px no topo do item ativo em `bg-primary` (única exceção onde laranja decora levemente, com função semântica).
- **Inativo:** ícone + label `text-muted-foreground`.
- **Fundo:** `bg-background border-t border-border`. Sem blur permanente (peso visual desnecessário). Sem sombra.
- **Veto:** badges grandes coloridos sobre ícones (usar dot 6px `bg-primary` no canto, sem número se ≤9 e "9+" se mais).
- **Nunca esconde no scroll** (regra core).

---

## 10. Inputs e forms

- **Altura:** `h-11` (44px) em mobile (regra core).
- **Font:** `text-base` (16px) para evitar zoom iOS — regra core.
- **Padding:** `px-3`. Border `border-border`, focus `border-ring ring-1 ring-ring`.
- **Label:** acima, `text-xs font-medium text-foreground mb-1.5`. Sem dois-pontos.
- **Helper/erro:** `text-xs mt-1.5`, helper `text-muted-foreground`, erro `text-destructive`.
- **Placeholder:** `text-muted-foreground/70`, exemplo concreto (regra microcopy).
- **Sem floating labels** (web-like). Sem ícone gigante à esquerda do input (máx 16px ghost).

---

## 11. Chips e badges

- **Altura:** `h-6` (24px) ou `h-5` (20px) micro.
- **Padding:** `px-2`. Radius `rounded-full` permitido (única exceção ao 6px).
- **Font:** `text-[11px] font-medium tabular-nums`.
- **Variants semânticas:**
  - Neutro: `bg-muted text-muted-foreground`
  - Sucesso/Em dia: `bg-emerald-500/10 text-emerald-700 dark:text-emerald-400`
  - Atenção: `bg-amber-500/10 text-amber-700 dark:text-amber-400`
  - Crítico/Acima do prazo: `bg-destructive/10 text-destructive`
  - Pendente (ação do usuário): `bg-primary/10 text-primary`
- **Sem borda colorida.** Apenas fill suave. Sem sombra. Sem gradiente.
- **Sem dot + texto + ícone juntos.** Escolher 1 grafia: dot+texto OU ícone+texto OU texto puro.

---

## 12. Pressed, hover e active states

- **Hover em mobile = irrelevante.** Não desenhar para hover; é o estado padrão em touch.
- **Active/pressed:** `active:bg-muted` em itens de lista, `active:scale-[0.98]` em botões. Transição 100ms.
- **Selected (segmented/tab):** fundo `bg-background` em cima de `bg-muted` (track), texto `text-foreground font-medium`. Sem laranja em segmented (laranja é ação, não seleção neutra). Exceção: segmented que representa ação ativa (ex: "Em andamento" vs "Arquivado") pode usar primary apenas no item ativo.
- **Long-press:** evitar como gesto primário. Se usado (ex: copiar mensagem), sempre ter equivalente via menu `⋯`.

---

## 13. Dark mode (Black Haze)

- **Background:** `bg-background` puro, sem tint colorido.
- **Card:** `bg-card` (~1 step acima do background). Diferença sutil ~4–6% luminância.
- **Texto:** `text-foreground` é off-white (não puro #FFF — cansa). Body em `text-foreground/85` quando massa de texto for grande.
- **Bordas:** `border-border` (não `border-white/20` arbitrário). Sutis.
- **Laranja:** mantém saturação. Não escurecer.
- **Semânticas (verde/amarelo/vermelho):** usar `*-400` no dark e `*-700` no light para contraste de leitura. Fill em `/10` mantém em ambos.
- **Veto:** sombras pretas pesadas (`shadow-2xl`), glow neon, qualquer `bg-black` literal (usar `bg-background`).

---

## 14. Empty states (compactos)

- Altura ≤ 200px. Sem ilustração grande.
- Ícone 24px `text-muted-foreground` + título 14 medium + descrição 12 muted (1 linha) + CTA opcional ghost.
- Centralizado verticalmente apenas se ocupar viewport; em seção interna, alinhar à esquerda.
- Ver `mobile-microcopy` §5 para texto canônico.

---

## 15. Loading e skeleton

- **Initial:** skeleton com `bg-muted animate-pulse rounded-md` mimicando a estrutura final (mesmo padding, mesma altura).
- **Refetch silencioso:** sem skeleton; manter dado anterior + indicador discreto (spinner 14px top-right).
- **Sem spinners centralizados gigantes** após o initial load.
- **Animação:** `animate-pulse` default do Tailwind. Sem shimmer customizado.

---

## 16. Overlays (Sheet/Dialog) — quick checks

(referência completa: `mobile-overlays-contract`)

- Bottom sheet: handle 36×4px `bg-muted-foreground/30 rounded-full` no topo, margem 8px.
- Dialog mobile: `max-w-[calc(100vw-2rem)]` com `mx-4`. Nunca full-screen acidental.
- Header de overlay: título 16 semibold + close button ghost top-right (20px ícone).
- Ações: primária à direita (ou bottom em sheet). Cancelar à esquerda/topo.
- Safe-area: bottom sheet sempre `pb-[env(safe-area-inset-bottom)]`.

---

## 17. Scroll rhythm

- `<main>` com `pb-[calc(60px+env(safe-area-inset-bottom)+1.5rem)]` (regra core) — conteúdo nunca colado na bottom-nav.
- `<main>` com `pt-3` após header. Sem `pt-6+` que cria "primeira tela vazia".
- Listas longas: divider sutil entre itens ou `gap-2` consistente. Sem alternância de cor (zebra) — anti-Apple.
- Sticky elements: máx 2 simultâneos (header + 1). Bottom CTA conta como sticky.

---

## 18. Animações

- **Entrada de rota:** opacity 0→1 + translateY 4px→0, 200ms ease-out. Sem slide horizontal acidental.
- **Sheets:** slide-up 250ms `cubic-bezier(0.32, 0.72, 0, 1)` (curva iOS).
- **Dialogs:** opacity 150ms + scale 0.96→1.
- **Skeleton:** `animate-pulse` (default).
- **Veto:** spring bouncy, parallax, rotação, framer-motion `whileHover` em mobile.

---

## 19. Áreas de toque

- **Mínimo 44×44pt** (regra core/HIG). Itens menores devem ter `before:absolute before:inset-0 before:-m-2` para expandir hit area sem alterar visual.
- **Distância entre toques:** ≥8px entre alvos adjacentes.
- **Lista de chamados/docs:** linha toda clicável, não apenas o título.

---

## 20. PR checklist final (binário)

- [ ] Todos os border-radius são exatamente 6px (exceto chips full e overlays nativos)?
- [ ] Nenhum `border-l-[3px+]` colorido em cards?
- [ ] Todos os ícones lucide com `strokeWidth=2` e tamanhos 14/16/20/24?
- [ ] Cores semânticas de ícone seguem o mapa (muted padrão, foreground ativo, primary só ação)?
- [ ] Laranja aparece apenas em: sticky CTA dominante, item de tab/segmented ativo, chip de pendência? Nenhum laranja decorativo?
- [ ] Padding de card é `p-3` ou `p-4` (nunca `p-5/6`)?
- [ ] Espaçamento vertical entre seções é múltiplo de 8?
- [ ] Header mobile é `h-12` + safe-area, sem subtítulo, sem H1 duplicado na tela?
- [ ] Bottom-nav é `h-14`, 4–5 itens, label 11px, ativo em foreground (não primary)?
- [ ] Inputs em mobile são `h-11` + `text-base` (sem zoom iOS)?
- [ ] Chips usam fill `/10` + texto colorido, sem borda colorida?
- [ ] Pressed state é `active:scale-[0.98]` em botões e `active:bg-muted` em itens de lista?
- [ ] Dark mode: nenhum `shadow-2xl`, nenhum `bg-black` literal, texto em `foreground` ou `foreground/85`?
- [ ] Empty states ≤200px, ícone 24px, sem ilustração grande?
- [ ] Skeleton mimica estrutura final, sem spinner gigante centralizado?
- [ ] Sheet com handle 36×4, safe-area bottom; Dialog com `mx-4`?
- [ ] Main tem `pb-[calc(60px+env(safe-area-inset-bottom)+1.5rem)]`?
- [ ] Animações ≤250ms, sem spring bouncy?
- [ ] Toda área de toque ≥44×44pt?
- [ ] Tabular nums em todo número?
- [ ] Texto não quebra com palavra órfã em H1/H2 (`text-balance`)?
- [ ] Nenhum componente parece de biblioteca diferente (radius, altura, tipografia coerentes)?

---

## 21. Vetos absolutos finais

- Sombras pesadas (`shadow-lg+`) fora de overlays nativos
- Gradientes decorativos
- Backdrop-blur em superfícies estáticas
- Ripple effect material-design
- Floating action buttons (FAB)
- Tabs/segmented com 4+ itens em mobile (vira scroll-x — proibido)
- Ícones com pesos misturados (1.5 e 2 na mesma tela)
- Border colorida grossa lateral em cards
- Laranja como destaque estético
- Texto maiúsculo (`uppercase`) em UI operacional (permitido apenas em micro-labels de seção `text-[10px] tracking-wider`)
- `font-bold` (700+) em mobile
- Zebra rows em listas
- Spinner gigante centralizado após initial load
- Toast com emoji ou exclamação
- Hover-only affordances (não funcionam em touch)
- Bordas em chips coloridos (só fill)

---

## 22. Filosofia operacional

> "Polimento Apple-level não é adicionar acabamento. É remover tudo que não merece estar lá, e ajustar o que sobrou até parecer inevitável."

Quando em dúvida entre duas variações: escolha a mais quieta. Quando em dúvida entre adicionar ou remover: remova. Quando em dúvida se algo é decorativo ou funcional: se você não consegue defender a função em 1 frase, é decorativo.
