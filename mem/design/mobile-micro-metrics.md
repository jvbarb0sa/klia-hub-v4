---
name: Mobile Data Visualization and Micro-Metrics
description: Contrato mobile KLIA HUB de visualização de dados — micro-métricas, progress bars, badges semânticos, prazos, percentuais e indicadores de tendência; prioriza leitura operacional rápida sobre dashboards espremidos
type: design
---

# Mobile Data Visualization and Micro-Metrics — `/client/*` (<768px)

Em mobile, **gráficos complexos geralmente falham**. A tela é pequena, o
olho não scaneia múltiplas séries, e o gesto de pinça é uma fricção.
A regra do KLIA HUB mobile é: **transforme dados em leitura operacional
rápida**, não em mini dashboards. Cada número na tela deve responder uma
pergunta operacional em ≤1 segundo de scanning.

Aplica em conjunto com mobile-perceptual-hierarchy, mobile-progressive-disclosure,
mobile-card-density, mobile-quick-actions e mobile-state-trust. Em conflito
sobre **como exibir um dado**, esta regra prevalece.

---

## 1. Princípio orientador

> Se uma métrica textual resolve melhor que um gráfico, use texto.
> Se um gráfico for necessário, ele deve responder uma pergunta clara
> e caber em 1/3 da altura da viewport.

Mobile não é desktop espremido. O cliente não quer "explorar dados" —
quer saber: **está atrasado? preciso decidir algo? qual a próxima ação?**

---

## 2. Anti-padrões de visualização mobile

| Anti-padrão | Por que falha no mobile | O que usar no lugar |
|---|---|---|
| Gráfico de pizza (donut) | Ângulos são difíceis de comparar; labels externas quebram layout | Progress bar + percentual textual |
| Gráfico de área empilhada | Múltiplas séries = massa visual indigerível | Sparkline de 1 série + tooltip opcional |
| Gráfico de barras horizontal com 8+ itens | Scroll excessivo; barras finas são difíceis de tocar | Lista numerada + micro-barra inline |
| Dashboard com 6+ KPIs visíveis | Carga cognitiva massiva; nenhum destaca | 2–3 KPIs por viewport; resto em detalhe |
| Mapa de calor / matriz de cores | Cores isoladas sem label são inacessíveis | Badge semântico com label textual |
| Linha do tempo vertical densa (>10 eventos) | Scroll infinito; perde contexto temporal | Collapsible + próximos 3 eventos |
| Animação de contagem demorada (>1.5s) | Falsa sensação de carregamento; impede scanning | Contagem instantânea ou ≤400ms |
| Gráfico 3D / sombra / gradiente em chart | Decorativo; reduz legibilidade; peso visual excessivo | Flat, 1–2 cores, hairline grid opcional |

---

## 3. Tipos de micro-métrica permitidos

Micro-métricas são **pequenos blocos de informação quantitativa** que
carregam significado sem precisar de eixo, legenda ou tooltip.

### 3.1 Métrica numérica isolada (KPI chip)

Usada em listas, headers de seção, cards de resumo.

```
Label (11/500 muted)          [sparkline 44×16 opcional]
Valor (18/600 foreground)     →───────→
```

Regras:
- Label: sempre presente. Nunca um número solto sem contexto.
- Sufixo: `%`, `d`, `h`, `min` — em 12/500 muted, colado ao valor.
- Sparkline: opcional. Só quando há série temporal real (≥7 pontos).
- Tonalidade: `neutral` (foreground), `positive` (success), `warning` (amber).
- Máximo 4 KPI chips visíveis simultaneamente. Em mobile, 2 por linha.

### 3.2 Progress bar

A progress bar mais eficiente do mobile é **linear, fina, sem animação
decorativa**, com label de percentual ao lado.

```
Etapa atual (13/500)              67%
[████████████████░░░░░░░░░░░░░░]  (h-1.5 ou h-2, rounded-full)
```

Regras:
- Altura: `h-1.5` (6px) ou `h-2` (8px). Nunca mais grossa.
- Borda arredondada: `rounded-full`.
- Cor de preenchimento: token semântico (primary para progresso normal,
  `status-warning` para crítico, `status-success` para concluído).
- Cor de fundo: `bg-muted` ou `bg-secondary`.
- Label percentual: à direita, 12/500, `tabular-nums`.
- **Nunca** gradiente no preenchimento. **Nunca** sombra.
- **Nunca** múltiplas barras aninhadas (barra dentro de barra).
- Animação de preenchimento: opcional, ≤300ms, `ease-out`, uma única vez.

### 3.3 Indicador de etapa (step dots)

Para progresso por etapas (obras, aprovações em fases).

```
●  ○  ○  ○  ○
```

Regras:
- Tamanho: 6px (`h-1.5 w-1.5`).
- Ativa: `bg-primary` (preenchido).
- Completa: `bg-primary/40` (preenchido atenuado).
- Futura: `bg-muted-foreground/30` (vazia).
- Máximo 7 dots visíveis. Mais etapas → "3 de 12" textual.
- Sem conexão de linha entre dots no mobile (ocupa espaço, não agrega).

### 3.4 Badge semântico (status + valor)

Combina label, valor e tom em um único elemento compacto.

```
[AlertCircle 14px] Atenção necessária · 2d
```

Regras:
- Ícone + label + valor separados por `·`.
- Ícone: 14px, cor do token semântico.
- Label: 12/500, token semântico.
- Valor: 12/500, `muted-foreground`.
- Background colorido: **vetado** em mobile. Fundo transparente + texto
  colorido é mais leve e mais legível.

### 3.5 Indicador de tendência (trend arrow + delta)

Para métricas que mudam no tempo (custo, prazo, progresso).

```
progresso      +12% esta semana
[████████████████░░░]  67%
```

Regras:
- Seta (`TrendingUp`/`TrendingDown`/`Minus`): 12px, cor semântica.
- Delta: 11/500, à direita do label ou abaixo do valor.
- Só usar quando o delta é operacionalmente relevante (ex.: "+2 etapas
  desde ontem"). Delta de 1% em progresso semanal = ruído.
- Delta sem tendência = não exibir.

---

## 4. Percentuais — tipografia e leitura

Percentuais são a métrica mais comum no KLIA HUB (progresso de obra,
aprovações, checklist). Tratá-los com disciplina tipográfica:

### 4.1 Formato

- Sempre sem casa decimal: `67%` (não `67.3%`).
- Sempre com `%` colado: sem espaço.
- Sempre `tabular-nums` para alinhamento vertical em listas.
- Tamanho contextual:
  - Hero/detalhe de obra: 18/600.
  - Card de obra (lista): 14/500.
  - Metadado de item: 12/400.

### 4.2 Percentual zero ou cem

- `0%` → exibir "Não iniciado" em vez de número quando possível.
- `100%` → exibir "Concluído" + checkmark. O número desaparece.
- `100%` em progresso parcial (ex.: etapa concluída, não obra) →
  "Etapa concluída" + checkmark pequeno.

### 4.3 Percentual em progress bar

Sempre acoplar percentual à barra — nunca barra solta sem número.
A barra dá referência visual rápida; o número dá precisão.

---

## 5. Prazos e temporalidade

Prazos são **decisões esperando**. A forma como exibimos tempo no
mobile deve criar urgência operacional, não ansiedade decorativa.

### 5.1 Unidade de tempo

- Sempre a menor unidade relevante: `d` (dias), não "2 semanas".
- Exceção: datas fixas exibem "15 Jan" quando o prazo é >30 dias.
- Hoje: "vence hoje" (vermelho, não laranja).
- Ontem: "1d atraso" (nunca "ontem" — ambiguo).
- Futuro: `5d restantes` (neutro), `2d restantes` (warning se ≤3d).

### 5.2 Formato por proximidade

| Distância | Formato mobile | Exemplo |
|---|---|---|
| Hoje | "vence hoje" | vence hoje |
| 1–3 dias | `Nd restantes` | 2d restantes |
| 4–14 dias | `Nd` | 7d |
| 15–30 dias | `dd MMM` | 15 Jan |
| >30 dias | `dd MMM yyyy` | 15 Jan 2026 |

### 5.3 Prazo em card de obra (lista)

```
Nome da obra (14/600)
Status · 67% · 7d restantes
```

O prazo fica na **mesma linha do metadado**, nunca em linha própria.
Isso preserva densidade sem criar hierarquia falsa.

### 5.4 Prazo crítico (atrasado ou ≤2 dias)

```
Nome da obra
[AlertTriangle 14px] Atenção necessária · 1d atraso
```

- Nunca usar laranja para prazo crítico. Laranja é ação/pendência.
- Atrasado = `text-destructive` (vermelho).
- ≤2 dias restantes = `text-amber-foreground` (atenção).

---

## 6. Status e saúde operacional

Status não é decoração. É **predição de comportamento**.

### 6.1 Tokens de status (reutilizar mobile-perceptual-hierarchy)

| Token | Uso | Formato |
|---|---|---|
| `text-primary` | pendência ativa do cliente | dot 6px + label |
| `text-amber-foreground` | atenção/risco moderado | ícone 14px + label |
| `text-destructive` | crítico/atrasado/erro | ícone 14px + label |
| `text-success-foreground` | concluído/confirmado | checkmark 14px + label |
| `text-muted-foreground` | neutro/pausado/encerrado | label sem ícone |

### 6.2 Saúde de obra (health indicator)

Quando há múltiplos sinais (prazo + progresso + pendências), sintetizar
em **um único indicador de saúde**:

```
Saúde: [●] Em dia        ou        [●] Atenção necessária
```

- Regras de saúde:
  - `completed` → "Concluído" (success).
  - `risk` ou atrasado → "Atenção necessária" (warning).
  - pendência ativa do cliente → "Aguardando decisão" (primary).
  - progresso <50% e prazo <30% decorrido → "Em dia" (foreground).
  - pausado → "Pausado" (muted).
- Nunca mais de 1 indicador de saúde por obra. Se há 3 problemas,
  o pior vence (crítico > warning > primary > neutro).

### 6.3 Status em lista vs detalhe

| Contexto | O que exibir |
|---|---|
| Lista de obras | Badge de saúde (1 linha) + % progresso |
| Detalhe de obra | Saúde + progress bar + etapa atual + prazo |
| Lista de aprovações | Status (pendente/aprovado/reprovado) + prazo |
| Lista de chamados | Status + "atualizado há Xh" |
| Resumo (home) | Próxima ação + saúde da obra em destaque |

---

## 7. Gráficos — quando sim, quando não

### 7.1 NÃO usar gráfico

- Uma única série com <5 pontos → lista textual.
- Comparação de 2–3 valores → KPI chips lado a lado.
- Proporção parte/todo → progress bar.
- Distribuição de status → badges com contagens.
- Evolução temporal curta (<7 dias) → delta textual.

### 7.2 USAR gráfico (com restrições)

| Tipo | Quando | Restrições mobile |
|---|---|---|
| Sparkline | tendência de série temporal | ≤44px largura, ≤16px altura, 1 cor, sem eixo |
| Mini Gantt | cronograma de múltiplas obras | altura ≤120px, barras ≥4px, sem interatividade |
| Micro barra | comparação de 3–5 valores | barras ≥4px, labels inline, sem grid |
| Step indicator | progresso por etapas | dots 6px, máx 7 visíveis, sem linha |

### 7.3 Mini Gantt específico

O Mini Gantt do KLIA HUB é um caso especial — cronograma de obras
em uma linha temporal horizontal.

Regras mobile:
- Altura total do componente: ≤120px.
- Cada linha (obra): altura 20–24px.
- Barra de progresso dentro da linha: ≥4px, `rounded-full`.
- Sem labels de data no eixo (ocupam espaço). Datas em tooltip opcional.
- Scroll horizontal permitido se >3 obras.
- Sem interatividade (clicar na barra não faz nada — navegação é por
  lista de obras abaixo).
- Cor da barra: token do status da obra (`primary`, `warning`, `success`).

---

## 8. Dark mode — calibração de dados visuais

Em dark mode, dados visuais precisam de calibração extra:

- Progress bar fundo: `bg-muted` (nunca `bg-border` — desaparece).
- Progress bar preenchimento: manter saturação, **aumentar luminância**
  em 5–8% em relação ao light mode (evita "buraco negro" na barra).
- Sparkline: cor `muted-foreground` com `opacity-70` (nunca branco puro).
- Badges de status: usar tokens `-foreground` (já calibrados para dark).
- Números em `tabular-nums` com peso 500–600 (nunca 400 em massa numérica).
- Setas de tendência: mesma cor do token semântico, sem brilho extra.

---

## 9. Por tela — o que exibir

### 9.1 Resumo (ClientDashboard mobile)

O que entra:
- **1 hero card** com: nome da obra + saúde + próxima ação + % progresso.
- **Prazo** em metadado da hero: "7d restantes" ou "Atenção necessária · 2d atraso".
- **Mini Gantt** colapsível (botão "Cronograma"), não visível por padrão.
- **Feed de atualizações**: sem métricas, só eventos textuais.

O que NÃO entra:
- KPI strip numérico (ocupa espaço, compete com hero).
- Sparklines no hero (ruído; o cliente quer saber o que fazer, não explorar).
- Múltiplas barras de progresso.

### 9.2 Obras — lista (ClientProjects mobile)

O que entra:
- **2 KPI chips** (máximo): obras ativas + progresso médio.
- **Card de obra**: nome + saúde + % + prazo (1 linha de metadado).
- **Mini Gantt** colapsível via botão (não expandido por padrão).

O que NÃO entra:
- KPI chip de "atenção necessária" se já mostrado no filtro/tab.
- Sparkline por obra.
- Barra de progresso por obra na lista (só % textual).

### 9.3 Obra — detalhe (ClientProjectDetail mobile)

O que entra:
- **Hero**: progress bar grande + % + etapa atual + prazo.
- **Step dots** ou "Etapa X de Y" para progresso por etapas.
- **Mini Gantt** se houver múltiplas sub-etapas com datas.
- **Tabs** com badges de contagem (documentos, chamados, aprovações).

O que NÃO entra:
- Múltiplas progress bars (obra + etapa + checklist). Sintetizar em 1.
- Gráfico de evolução de custo (não expor financeiro no portal cliente).
- Timeline vertical densa.

### 9.4 Aprovações — lista

O que entra:
- **Badge de status**: "Pendente · há 3d" ou "Aprovado · há 1d".
- **Prazo** quando aplicável.
- **Contagem** no header: "3 pendentes".

O que NÃO entra:
- Progresso de aprovação (não faz sentido; é binária).
- Gráfico de histórico.

### 9.5 Chamados — lista

O que entra:
- **Status** + "atualizado há Xh".
- **Badge de prioridade** quando crítico.
- **Contagem** no header.

O que NÃO entra:
- Métricas de tempo de resposta (não expor SLA no portal).
- Gráficos.

### 9.6 Documentos

O que entra:
- **Tipo + data + tamanho** (metadado).
- **Badge "Novo"** quando ≤7 dias.
- **Contagem** por categoria.

O que NÃO entra:
- Gráfico de volume.
- Progresso de upload (vai para mobile-state-trust).

---

## 10. Integração com progressive disclosure

Métricas complexas ou secundárias não desaparecem — são **reveladas em
camadas**:

| Camada | O que exibir | Como acessar |
|---|---|---|
| L1 (superfície) | 1–2 métricas críticas | visível no card |
| L2 (expandido) | detalhamento de progresso, histórico de etapas | tap no card → sheet |
| L3 (profundo) | série temporal completa, comparações, análise | tab "Detalhes" dentro do sheet |

Exemplo: card de obra mostra 67% (L1). Tap abre sheet com progress
bar + etapa atual + prazo (L2). Tab "Evolução" dentro do sheet mostra
sparkline de 30 dias (L3).

---

## 11. Anti-padrões de métricas

- Número sem label (ex.: `67` solto — o cliente não sabe se é %, dias,
  ou reais).
- Dois números do mesmo tamanho competindo no mesmo card.
- Progress bar sem percentual.
- Percentual com casa decimal em progresso de obra.
- Sparkline com tooltip obrigatório (mobile não tem hover).
- Gráfico que exige pinça para ser lido.
- Badge de status só por cor, sem label textual.
- Métrica de "saúde geral" sem regra transparente (ex.: "Saúde: 85%" —
  o que significa 85%? De onde vem?).
- Delta de tendência em métrica estática (ex.: "custo total: +0%").
- Comparar períodos incompletos ("esta semana vs semana passada" quando
  a semana atual tem 2 dias).

---

## 12. Checklist de PR (micro-métricas e visualização)

- [ ] Cada número tem label contextual clara
- [ ] Percentuais sem casa decimal, com `%` colado, `tabular-nums`
- [ ] Progress bar acompanha percentual textual (nunca solta)
- [ ] Progress bar: h-1.5 ou h-2, rounded-full, sem gradiente/sombra
- [ ] Step dots ≤7 visíveis, 6px, sem linha conectora
- [ ] KPI chips: máx 4 visíveis, label 11/500 + valor 18/600
- [ ] Sparklines: ≤44×16, 1 cor, sem eixo, série real ≥7 pontos
- [ ] Mini Gantt: ≤120px altura, barras ≥4px, sem interatividade
- [ ] Prazos em unidade mínima (`d`), formato por proximidade
- [ ] Status com label textual (não só cor)
- [ ] 1 indicador de saúde por entidade (nunca múltiplos)
- [ ] Dark mode: progress bar fundo `bg-muted`, preenchimento +5–8% luminância

Falhou 1 → não aprovado.
