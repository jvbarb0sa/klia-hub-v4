---
name: Mobile Progressive Disclosure
description: Contrato de revelação progressiva mobile KLIA HUB — o que entra em superfície, o que vai pra detalhe/accordion/sheet/tab leve, por tela
type: design
---

# Mobile Progressive Disclosure — `/client/*` (<768px)

Mobile não mostra tudo. Mobile revela em camadas. **Primeiro clareza,
depois profundidade.** Superfície simples, profundidade rica.

Aplica em conjunto com mobile-directive-kl-control, mobile-card-density,
mobile-information-hierarchy, mobile-audit-acceptance e
mobile-thumb-ergonomics. Em conflito sobre **o que aparece em
superfície**, esta regra prevalece.

---

## 1. Modelo de camadas de informação

Toda tela mobile tem 3 camadas de informação, do raso ao profundo:

```
L1 — SUPERFÍCIE (visível sem rolar, sem tocar)
     o essencial pra decidir ou orientar

L2 — APROFUNDAMENTO 1-TAP
     accordion expand, tab leve, sheet de detalhe rápido,
     "ver mais", segmented control

L3 — PROFUNDIDADE
     rota de detalhe (push), histórico completo,
     anexos, comentários, logs, auditoria
```

Regra: cada nível adiciona contexto, **nunca repete** o anterior.
Se L2 mostra a mesma coisa que L1, L2 é decorativo → remover.

---

## 2. Critério: o que entra em L1

Pergunta única: **"Sem isso o usuário não decide nem se orienta?"**
Se sim → L1. Se não → L2/L3.

Por entidade:

| Entidade | L1 (superfície) | L2 (1-tap) | L3 (detalhe) |
|---|---|---|---|
| Obra (card) | nome, status, % progresso, próximo evento | responsável, datas, último update | cronograma completo, equipe, documentos, atualizações, histórico |
| Aprovação (card) | tipo, obra, prazo, status "depende de mim" | descrição curta, solicitante | anexos, histórico de versões, comentários, decisão anterior |
| Chamado (card) | título, status, última atualização | canal, responsável KL | thread completa, anexos, eventos do sistema |
| Documento (linha) | nome, tipo, data | tamanho, versão | preview, histórico de versões, assinaturas |
| Atualização (item) | título, tipo, "há Xh" | obra, autor | corpo completo, anexos, reações |
| Pendência (dashboard) | tipo + 1 frase ("3 aprovações esperando você") | — | rota de detalhe |
| Conta/Perfil (Mais) | nome, e-mail, cliente atual | preferências, notificações | troca de senha, sessões, integrações, logs |

Vetos em L1: histórico, comentários, anexos, logs, auditoria, datas
secundárias, IDs, tags decorativas.

---

## 3. Mecanismos de L2 — quando usar cada um

| Mecanismo | Usar para | Não usar para |
|---|---|---|
| **Accordion** | grupos opcionais de leitura curta (FAQ-like, "Detalhes técnicos", "Histórico recente 3 itens") | conteúdo principal, decisão, lista longa |
| **Sheet de ação** | filtros, menu contextual do item, ação rápida sem sair da tela | conteúdo permanente, navegação |
| **Tab leve** (segmented) | 2–3 subseções **paralelas** do mesmo item (ex.: Aprovações Abertas / Decididas) | mais de 3 abas, hierarquia (use rota) |
| **"Ver mais" inline** | esticar texto longo (descrição, comentário) | listas, grids |
| **Push route (detalhe)** | toda informação rica, edição, multi-step | accordion gigante, sheet com scroll infinito |
| **Dialog** | confirmação destrutiva, decisão única bloqueante | leitura, filtro, navegação |

Hard rule: **nunca aninhar mecanismos** (accordion dentro de sheet
dentro de tab). Se precisa de 2 níveis de L2, vira L3 (push route).

---

## 4. Tela por tela — contrato de disclosure

### `/client` — Resumo (Dashboard)
- **L1:** Saudação curta (1 linha) · 1 "próxima ação" · contagem de pendências (3 chips: aprovações, chamados, documentos) · obra em destaque (1 card compacto).
- **L2:** "Ver pendências" abre a aba correspondente da bottom nav (não accordion). Atalhos não-nav ("Última atualização", "Documentos novos") como linhas densas, máx 3.
- **L3:** Detalhe de obra ou pendência via push route.
- **Veto:** cards de métrica decorativos, grids 2×2 de KPI, "atividade recente" infinita na home.

### `/client/projects` — Obras (lista)
- **L1 (card):** nome, status chip, barra de progresso 2px, próximo evento ("Vistoria em 3 dias").
- **L2:** sheet de filtro (bottom-up), `...` por item para silenciar/favoritar.
- **L3:** push para `/client/projects/:id`.
- **Veto:** mostrar responsável, datas, tags, equipe no card. Vai pra L3.

### `/client/projects/:id` — Obra detalhe
- **L1 (hero compacto):** nome (no header), status, % progresso, próxima ação.
- **L2 (tabs leves):** Visão · Cronograma · Atualizações · Documentos (4 max). Conteúdo de cada tab é denso mas escaneável.
- **L3:** push para item específico (etapa, documento, atualização).
- **Accordion permitido:** dentro de "Visão", grupos opcionais como "Detalhes técnicos" recolhidos por padrão.
- **Veto:** mostrar tudo de uma vez sem tabs; hero grande com banner.

### `/client/approvals` — Aprovações
- **L1 (lista):** indicador "depende de mim" à esquerda · tipo · obra · prazo · status.
- **L2:** segmented control no topo ("Pendentes" / "Decididas"), default "Pendentes". Sheet de filtro por obra/tipo.
- **L3:** push para `/client/approvals/:id` com:
  - L3.1 (visível ao abrir): decisão necessária (botões Aprovar/Recusar sticky bottom), descrição curta, solicitante, prazo.
  - L3.2 (accordion ou tab inferior): anexos, histórico de versões, comentários, decisão anterior.
- **Veto:** mostrar anexos/comentários no card da lista; abrir histórico antes da decisão.

### `/client/tickets` — Chamados
- **L1 (lista):** título, status, "atualizado há Xh", canal (ícone 16px).
- **L2:** segmented "Abertos" / "Fechados" (default Abertos); `+` no header para novo (sem FAB).
- **L3:** push para `/client/tickets/:id` com:
  - L3.1: status atual, próxima resposta esperada, thread mais recente (últimas 3 mensagens), input bar fixo na base.
  - L3.2 ("Ver histórico completo" inline): mensagens antigas carregadas sob demanda; eventos do sistema em accordion "Atividade".
- **Veto:** mostrar thread completa de cara; expor IDs internos.

### `/client/documents` — Documentos
- **L1 (linha densa):** ícone 20px · nome · tipo · data.
- **L2:** chips wrap por categoria (não segmented com scroll-X); sheet de filtro por obra/tipo/data; `...` para mover/compartilhar.
- **L3:** push para preview do documento + accordion "Versões" + "Assinaturas".
- **Veto:** thumbnail grande na linha, tags decorativas, contagem de downloads.

### `/client/timeline` — Atualizações
- **L1 (item):** título · tipo (ícone 16px) · "há Xh" · obra (microlabel).
- **L2:** "Ver mais" inline expande corpo curto (≤3 linhas); reações inline.
- **L3:** push para atualização completa com anexos e contexto da obra.
- **Veto:** abrir corpo completo por padrão; border-l grosso colorido.

### `/client/more` — Mais (perfil/conta)
- **L1 (lista densa):** Perfil · Notificações · Equipe · Documentos secundários · Sair. Cada linha `min-h-14` com hairline divisor.
- **L2:** dentro de "Notificações", grupos por canal em accordion (Push / E-mail).
- **L3:** push para configurações específicas (trocar senha, sessões, integrações).
- **Sair:** sempre Dialog de confirmação.
- **Veto:** mostrar todas as configurações em uma única scroll longa; sub-tabs em "Mais".

### `/client/weekly-summary` — Resumo semanal
- **L1:** cabeçalho da semana (X) · 3 blocos densos: "Avançou" / "Travou" / "Depende de você" (3 linhas cada, máx).
- **L2:** cada bloco com "Ver detalhe" → push para item.
- **L3:** detalhe individual da obra/aprovação/chamado.
- **Veto:** gráficos pesados, múltiplos hero, exportação em destaque (vai pro menu `...`).

---

## 5. Regras de accordion

- Fechado por padrão em L2. Aberto só se for **a informação principal**
  e estiver dentro de uma tab (ex.: "Decisão" em detalhe de aprovação).
- Label do accordion = sintético + contagem opcional ("Anexos (3)").
- Animação: usar `accordion-down/up` 200ms do preset Tailwind do projeto.
- Sem accordion aninhado.
- Sem accordion como único caminho para ação primária — ação primária
  fica em L1 ou em sticky bottom.

---

## 6. Regras de tab leve (segmented)

- Máx **3 abas**. Acima disso, vira filtro (sheet) ou rota separada.
- Abas são **paralelas** (mesma natureza de conteúdo, recorte
  diferente). Nunca hierárquicas.
- Default na aba mais comum (ex.: "Pendentes", "Abertos").
- Conteúdo de cada aba carrega lazy se >200ms.
- Mudança de aba: cross-fade 120ms (coreografia espacial), scroll
  preservado por aba.
- Sem scroll-X em segmented; se não cabe em 3 itens lado a lado, é
  filtro.

---

## 7. Regras de push route (L3)

- L3 é o lugar de **toda** profundidade. Não tente espremer L3 em L2.
- Header de L3 mostra contexto da origem (botão voltar 44px + título).
- L3 pode ter suas próprias tabs leves internas (máx 3).
- L3 substitui a bottom nav por barra de ação sticky quando há decisão.
- Back restaura scroll exato da lista (mobile-spatial-choreography §4).

---

## 8. Anti-overload — sinais de tela sobrecarregada

Se algum destes for verdade, a tela viola disclosure e precisa refatorar:

- Hero/topo ocupa >40% da viewport sem informação acionável.
- 2+ CTAs primários visíveis ao mesmo tempo.
- Card de lista com >5 metadados.
- Accordion aberto por padrão + mais de 1.
- Mais de 3 abas leves.
- Scroll vertical longo (>3 viewports) sem mecanismo de pulo.
- Repetição da mesma informação em superfície e dentro de accordion.
- Filtros com scroll-X.
- Tabela horizontal.

---

## 9. Princípios

1. **Pergunta única:** "Sem isso ele decide?" Não → fora de L1.
2. **Subtração antes de adição:** começar tirando, não adicionando "ver mais".
3. **Profundidade tem custo zero:** push route é grátis ergonomicamente; usar.
4. **Acordeão é exceção, não regra:** se virou padrão, está errado.
5. **Sem repetição entre camadas:** L2 e L3 nunca exibem o mesmo bloco.
6. **Carga cognitiva é orçamento:** 5 elementos primários por tela é o teto.

---

## 10. Checklist de PR (disclosure)

- [ ] L1 contém só o que é necessário para decidir/orientar
- [ ] Nenhuma informação aparece em 2 camadas
- [ ] Accordion fechado por padrão (exceto decisão em detalhe)
- [ ] Máx 3 tabs leves; sem hierarquia entre abas; sem scroll-X
- [ ] Push route usada para histórico, anexos, comentários, logs
- [ ] Dialog para decisão destrutiva; Sheet para filtro/ação rápida
- [ ] ≤5 elementos primários em superfície
- [ ] Sem 2 CTAs primários simultâneos
- [ ] Sem tabela horizontal, sem filtro com scroll-X
- [ ] Back restaura scroll da camada anterior
- [ ] Nenhum mecanismo de L2 aninhado em outro

Falhou 1 → não aprovado.
