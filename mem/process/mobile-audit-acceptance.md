---
name: Mobile Audit Acceptance Criteria
description: Rubrica de aceite final do mobile KLIA HUB, auditoria por tela com severidade e fila de correções priorizada
type: process
---

# Mobile Audit — Acceptance Criteria (KLIA HUB / `/client/*`, <768px)

Fechamento da diretriz mobile. Consolida mobile-directive-kl-control,
mobile-rules, mobile-hierarchy-density, mobile-card-density,
mobile-typography, mobile-empty-loading-error-states,
mobile-dark-mode-depth, mobile-anti-patterns, anti-ai-ui-rules e
client-portal-baseline em uma rubrica binária + auditoria atual.

Toda PR que toca tela mobile passa nesta rubrica antes de merge.

---

## 1. Rubrica de aceite (binária — passa/não passa)

Tela aprovada quando **todos** os itens são `true`:

1. **Intenção dominante.** Responde a 1 (no máx. 2) das 4 perguntas:
   o que acontece / o que depende de mim / onde vejo minha obra / como falo com a KL.
2. **3 segundos.** Bate o olho e entende: onde estou, estado atual, próxima ação. Sem rolar.
3. **Ação principal clara.** 0 ou 1 CTA primário visível. Nunca 2+.
4. **Bottom nav não compete.** ≤5 itens, sem badge decorativo, ativo discreto, nunca duplicada no topo, nunca esconde no scroll.
5. **Cards compactos e úteis.** Cada card justifica o espaço (nome + status + 1 métrica + ação ou metadado). Sem container vazio, sem ícone decorativo.
6. **Títulos calibrados.** Hero ≤22px só na home. Demais: 17/600. Sem repetir nome da tela em 2 lugares. Sem subtítulo longo.
7. **Empty states curtos e acionáveis.** ≤2 linhas + CTA ghost opcional. Sem ilustração, sem `min-h-[60vh]`, sem laranja.
8. **Inputs confortáveis.** `h-11` + `text-base` (16px, sem zoom iOS), hairline border, focus `ring-1 ring-ring`.
9. **Dark mode com profundidade sem peso.** Hierarquia por steps de cinza (Black Haze), hairline borders, sem `shadow-md+`, sem glow.
10. **Laranja com função.** 1 ponto por tela. Só em CTA primário, status crítico ou pendência. Nunca em link, hover, positivo ou decorativo.
11. **Estados cobertos.** loading (skeleton estrutural), empty, erro, disabled, sucesso (toast curto). Nenhum estado branco.
12. **Não é desktop espremido.** Sem tabelas com scroll-X, sem grids 3+ col, sem sidebar, sem hover-only.
13. **100% design system.** Zero cor hardcoded, zero `shadow-*` fora dos tokens, zero ícone fora de `lucide-react`, radius fixo 6px.
14. **Zero seção decorativa.** Toda seção serve a uma das 4 perguntas. Se não serve, sai.
15. **Zero cara de IA.** Sem gradiente decorativo, sem glassmorphism, sem pills coloridas, sem hero inflado, sem "Welcome back ✨".

Falhou 1 → não aprovado. Sem nota parcial.

---

## 2. Severidade

- **Crítico** — quebra de uso real (não dá pra decidir, esconde ação, iOS dá zoom em input, scroll-X em controle, bottom nav some).
- **Alto** — quebra de hierarquia ou cara de IA (hero inflado, 2 CTAs competindo, card decorativo, laranja em 5 lugares, dark sem profundidade).
- **Médio** — densidade/clareza (padding excessivo, título repetido, metadado em peso errado, empty state grande).
- **Baixo** — polimento (tracking, line-height, microcopy, ordem de metadados).

Execução: críticos → altos → médios → baixos, **sempre por tela inteira**.

---

## 3. Auditoria atual — problemas por tela

Levantamento de `/client/*` no mobile. Formato: `[severidade] problema → regra violada`.

### `/client` — ClientDashboard (Resumo)
- [alto] Hero com subtítulo + chip de contexto → mobile-hierarchy-density (1 linha de contexto basta).
- [médio] `DashboardQuickAccess` repete itens da bottom nav → trocar por atalhos não-nav ("Última atualização", "Documentos novos").
- [médio] `DashboardPendingActions` + `DashboardNextAction` competem como 2 CTAs → consolidar: 1 próxima ação + lista de pendências sem CTA próprio.
- [baixo] Espaçamento entre seções >24px em algumas resoluções → `space-y-4` (16px).

### `/client/projects` — ClientProjects (Obras)
- [crítico] Filtros/segmented control podem gerar scroll-X em 360px → converter para wrap ou bottom sheet de filtro.
- [alto] Cards mostram demais (nome + status + barra + datas + responsável + tags) → mobile-card-density: nome + status + progresso + próximo evento.
- [médio] Subtítulo "Acompanhe suas obras" redundante com a rota → remover.

### `/client/projects/:id` — ClientProjectDetail
- [alto] `ProjectDetailHero` alto demais → reduzir a 1 linha de status + barra de progresso + CTA único.
- [alto] Tabs internas podem encavalar bottom nav → tabs sticky abaixo do header e `<main>` com `pb-[calc(60px+env(safe-area-inset-bottom)+1.5rem)]`.
- [médio] Nome da obra repetido em header + hero + breadcrumb → manter só no header.

### `/client/approvals` — ClientApprovalsPage
- [crítico] Falta indicador inequívoco de "depende de mim" → status chip primário à esquerda do título, laranja só se pendente do cliente.
- [alto] CTA "Aprovar"/"Recusar" no card duplica detalhe → 1 CTA "Decidir" no card; ações reais no detalhe.
- [médio] Empty state centralizado e grande → contrato mobile-empty-loading-error-states (left-aligned, 20px icon, "Nada esperando por você.").

### `/client/tickets` — ClientTickets (Chamados)
- [alto] Lista mistura abertos/fechados sem separador claro → tab discreta, default "Abertos".
- [alto] Metadados do card todos no mesmo peso → título 14/600, status chip, "atualizado há Xh" em 12/500 muted.
- [médio] FAB "+ Novo chamado" duplica CTA do header → manter apenas no header.
- [médio] Empty genérico → "Nenhum chamado aberto. Use chamados para registrar dúvidas e solicitações com rastreio."

### `/client/documents` — ClientDocuments
- [alto] Segmented control de categorias com scroll-X → chips wrap ou sheet de filtro.
- [médio] Cards com ícone grande + thumbnail decorativa → linha densa: ícone 20px + nome (line-clamp-1) + metadado (tipo · data) + ação.
- [baixo] Falta `tabular-nums` em tamanhos e datas.

### `/client/timeline` — ClientTimeline (Atualizações)
- [alto] Cards com border-l grosso colorido → no-thick-colored-borders veta. Substituir por dot 6px + hairline.
- [médio] Data em peso igual ao título → 12/500 muted, microlabel acima.
- [baixo] Sem estado de fim de lista discreto ("Você está em dia.").

### `/client/team` — ClientTeam
- [médio] Avatares grandes + cards altos → linha densa: avatar 32px + nome 14/600 + papel 12/500 muted + ação.
- [baixo] Tela de baixa frequência → mover para "Mais" (já regra), remover da nav principal.

### `/client/profile` + `/client/settings` (em "Mais")
- [médio] `ClientSettings.tsx` quase vazio → "Mais" agrupa Perfil, Configurações, Documentos secundários, Equipe e Sair em lista densa com divisor hairline.
- [baixo] Sair sem confirmação → Dialog (não Drawer).

### `/client/weekly-summary` — ClientWeeklySummary
- [alto] Tela longa com múltiplos hero/blocos decorativos → reduzir a 1 cabeçalho (semana X) + 3 blocos densos (avançou / travou / depende de você) + 1 CTA "Abrir relatório".
- [médio] Gráficos pesados → linha-resumo textual + sparkline 1px (sem eixo, sem grid).

### Bottom nav (global)
- [crítico] Nunca esconde no scroll. `fixed bottom-0` + `pb-[env(safe-area-inset-bottom)]`, altura 60px.
- [alto] Badge = dot 6px sem número, exceto Aprovações (número até 99+).
- [médio] Ativo: `text-primary` + label 600. Sem pill, sem indicador animado.

### Header mobile (global)
- [alto] Não duplicar título quando há H1 abaixo. Header mostra contexto (cliente/projeto).
- [médio] Avatar/menu 36px, sem badge decorativo.

---

## 4. Fila de correção priorizada

**Onda 1 — Críticos (bloqueia release)**
1. Remover scroll-X de filtros em Obras e Documentos.
2. Indicador "depende de mim" em Aprovações.
3. Bottom nav fixa, safe-area, `<main>` com padding-bottom correto.

**Onda 2 — Altos (cara de produto)**
4. Reduzir hero do ProjectDetail.
5. Trocar border-l grosso da Timeline por dot + hairline.
6. Compactar cards de Obras, Chamados e Documentos.
7. Segmentar Chamados por status; remover FAB redundante.
8. Enxugar Weekly Summary (3 blocos + 1 CTA).
9. Consolidar Dashboard (1 próxima ação + pendências sem CTA próprio).

**Onda 3 — Médios (clareza)**
10. Remover subtítulos redundantes.
11. Empty states no contrato.
12. Quick Access do Dashboard sem duplicar nav.
13. Header sem duplicar título.
14. Equipe em "Mais"; lista densa em Mais.

**Onda 4 — Baixos (polimento)**
15. `tabular-nums` em datas, tamanhos, %.
16. Tracking/line-height conforme mobile-typography.
17. "Você está em dia." no fim das Atualizações.
18. Sair via Dialog.

---

## 5. Checklist de PR

- [ ] Tela responde a 1 das 4 perguntas e tem intenção dominante
- [ ] 0 ou 1 CTA primário visível
- [ ] Sem scroll-X em controle
- [ ] Inputs `h-11` + `text-base`
- [ ] Bottom nav fixa, safe-area, `<main>` com padding-bottom correto
- [ ] Cards compactos (nome + status + 1 métrica + ação)
- [ ] Hero só na home; demais H1 17/600
- [ ] Empty/loading/erro/disabled/sucesso cobertos
- [ ] Laranja em ≤1 elemento por tela e com função
- [ ] Zero shadow-md+, zero gradiente decorativo, zero border-l grosso colorido
- [ ] Zero cor hardcoded, zero ícone fora de lucide-react, radius 6px
- [ ] Nenhuma seção decorativa

Sem 100% dos itens marcados, PR não entra.

---

## 6. Como usar

- Auditoria: rodar este documento tela a tela antes de cada release.
- Refino editorial: **subtração antes de adição** (editorial-refinement-mandate).
- Conflito de regra: mobile-directive-kl-control vence; depois esta rubrica; depois memórias específicas.
- Rubrica binária: não existe "quase aprovado".
