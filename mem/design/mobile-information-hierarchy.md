---
name: Mobile Information Hierarchy (per-screen contract)
description: Contrato de hierarquia de informação por tela mobile. Define intenção dominante, ordem fixa de blocos, regras de header/título/CTA e o que cortar. Vale para todo /client/* em viewport mobile (<768px). Complementa Mobile Directive (Master) e Mobile Hierarchy & Density.
type: design
---

# Hierarquia de informação — mobile (KL Control)

Regra central: **uma tela mobile tem uma intenção dominante.** Tudo que não serve à intenção sai, é colapsado, ou desce.

## Estrutura canônica (toda tela)

```
1. Header compacto         — sticky, 44–52px, voltar/contexto + ação rara
2. Título direto           — 17–20px, 1 linha, sem subtítulo se evitável
3. Contexto essencial      — 1 linha de meta (contagem, status, prazo)
4. Conteúdo principal      — lista/card único; intenção dominante
5. Ação primária           — inline no item ativo OU CTA único no topo
6. Ações secundárias       — filtros leves, menu "Mais"
```

**Vetos universais:**
- Hero card grande (>18vh) fora de Resumo.
- Repetir o nome da tela em header + título + breadcrumb.
- Subtítulo descritivo do que a tela faz ("Acompanhe suas aprovações pendentes…"). O conteúdo se explica.
- 2+ cards "wrapper" ao redor do mesmo dado.
- KPI grid quando a intenção é tomar 1 decisão.
- Animação de entrada com stagger em re-render (filtro, paginação, navegação interna).

## Por tela (escopo cliente)

### `/client/dashboard` — Resumo
**Intenção:** entender estado + ver próxima ação.
1. Header: saudação + data + meta (obras ativas · pendências · próx. prazo) em 1 linha
2. Hero da obra (DashboardHeroCard) — única exceção a "sem hero"
3. Atividade recente (DashboardActivityFeed) — máx 5
4. Cronograma compacto (MiniGantt)
5. Responsável (1 linha)
**Cortar:** quick-access duplicado, "today card" se vazio, descrições explicativas.

### `/client/projects` — Obras
**Intenção:** achar uma obra e abrir.
1. Header: "Obras" + meta `{n} ativas · {n} atenção`
2. Busca (se >5 obras) + tabs leves (`Todas · Em andamento · Atenção · Concluídas`)
3. Lista densa de `ProjectMobileCard`
**Cortar:** KPI strip de "média de progresso", sparklines, mini-gantt geral (mover para `/cronograma`), hero, subtítulo da página.

### `/client/approvals` — Aprovações
**Intenção:** decidir (aprovar/reprovar).
1. Header: "Aprovações" + meta `{n} pendentes`
2. Entrada já filtrada em **Pendentes** (chip ativo, outras pelo segmented control)
3. Lista de pendências; cada item mostra: obra · título · 2 linhas de contexto · foto/thumb · **Aprovar | Reprovar** inline (thumb-zone)
4. Histórico (aprovadas/reprovadas) atrás de chip, não default
**Cortar:** card de busca/filtro topo se ≤8 itens, contadores grandes, hero, descrição.

### `/client/tickets` — Chamados
**Intenção:** abrir novo OU responder existente.
1. Header: "Chamados" + meta `{n} abertos · {n} aguardando você`
2. CTA "Abrir chamado" — botão único, full-width, abaixo do meta (thumb-zone alta)
3. Lista de chamados densa; badge "Resposta nova" quando aplicável
4. Filtro de status atrás de chip
**Cortar:** empty state ilustrado gigante, KPI cards, hero, busca quando ≤8 itens.

### `/client/documents` — Documentos
**Intenção:** encontrar e abrir um documento.
1. Header: "Documentos" + meta `{n} arquivos · {n} novos`
2. Segmented control (Todos · Plantas · Contratos · Fotos · Outros) — já no baseline
3. Lista densa (ícone tipo · nome · data · obra · ação abrir)
4. Busca aparece ao tocar ícone, não ocupa espaço fixo
**Cortar:** grid de pastas, thumbnails grandes, hero.

### `/client/timeline` — Atualizações
**Intenção:** ler o que aconteceu.
1. Header: "Atualizações" + meta `últimas {n}`
2. Filtro de obra (chip único) se >1 obra
3. Feed denso (MobileTimelineFeed)
**Cortar:** título "Linha do tempo", agrupamentos visuais pesados, separators decorativos entre dias (usar data inline no item).

### `/client/projects/:id` — Detalhe da obra
**Intenção:** entender estado da obra + decidir o que fazer agora.
1. Header: voltar + nome da obra (truncado) + status chip
2. **Bloco "Estado atual"**: etapa atual · progresso · próximo marco · prazo restante
3. **Bloco "O que depende de você"**: aprovações + chamados pendentes daquela obra (se houver)
4. Tabs leves (Visão geral · Atualizações · Documentos · Equipe)
5. Conteúdo da aba ativa
**Cortar:** hero da obra (já está no item 2), galeria grande no topo, KPI grid 4-col, repetição do nome em múltiplos lugares.
**Refatoração estrutural** (Fase 3): requer aprovação separada antes de aplicar.

### `/client/team` — Equipe
**Intenção:** saber com quem falar.
1. Header: "Equipe" + meta `{n} membros`
2. Lista densa (avatar · nome · papel · ação contato)
**Cortar:** cards grandes por membro, hero, busca se ≤8.

### `/client/profile` + `/client/settings` — Mais / Conta
**Intenção:** ajustar dados secundários.
1. Header: "Conta" / "Configurações" (sem subtítulo)
2. Lista de seções (estilo iOS Settings): rótulo · valor atual · chevron
3. Ação destrutiva ("Sair") no fim, separada por gap
**Cortar:** cards grandes por seção, hero, tabs com peso, ilustrações.

## Regras de título (mobile)

| Tela | Tamanho título | Subtítulo |
|---|---|---|
| Resumo (saudação) | 22px | 1 linha de meta |
| Detalhe da obra | 17–18px (nome) | status chip |
| Listas (Obras, Aprovações, Chamados, Docs, Atualizações) | 17px | meta 1 linha |
| Conta/Configurações | 17px | nenhum |
| Detalhe interno (item da lista aberto em dialog) | 16px | — |

**Veto:** título mobile ≥ 24px fora da saudação. **Veto:** subtítulo com 2+ linhas em qualquer tela operacional.

## Regras de CTA por tela

- **Uma ação primária visível por tela.** Demais ações em chevron, "Mais", ou inline no item.
- CTA primário fica na thumb-zone (40% inferior) OU como botão único logo abaixo do meta (acima da lista).
- Laranja KL só no CTA primário OU em status crítico. Nunca em 2 elementos simultâneos.
- Sem CTA flutuante (FAB). Sem barra fixa adicional acima da bottom-nav.

## Checklist de revisão (por PR mobile)

- [ ] A tela tem 1 intenção dominante identificável em 1 frase
- [ ] Header compacto (≤52px), título ≤20px, sem subtítulo redundante
- [ ] Meta de contexto cabe em 1 linha
- [ ] Nenhum card é wrapper vazio de outro card
- [ ] 1 CTA primário visível (ou nenhum, se a tela é só leitura)
- [ ] Laranja aparece no máximo em 1 lugar
- [ ] Sem hero fora de `/client/dashboard`
- [ ] Nome da tela aparece 1 vez (no título ou header, não nos dois)
- [ ] Conteúdo útil visível sem scroll inicial em iPhone 15 (390×844)