---
name: Mobile Perceptual Hierarchy and Intent-Based Contrast
description: Contrato mobile KLIA HUB de hierarquia perceptual — contraste por intenção (não estética), papéis dominante/suporte/metadado, uso disciplinado de laranja, calibração de dark mode
type: design
---

# Mobile Perceptual Hierarchy — `/client/*` (<768px)

A tela é entendida pelo **olho antes da mente**. Hierarquia perceptual
no KLIA HUB é decidida por **intenção operacional**, não por estética.
Cada elemento tem papel definido; cada contraste serve a uma decisão.

Aplica em conjunto com mobile-typography, mobile-dark-mode-depth,
mobile-card-density, mobile-information-hierarchy, mobile-progressive-disclosure
e mobile-directive-kl-control. Em conflito sobre **peso visual**, esta
regra prevalece.

---

## 1. Os 3 papéis perceptuais

Toda informação na tela ocupa **um único** dos três papéis:

| Papel | Função | Carrega | Como se diferencia |
|---|---|---|---|
| **Dominante** | o que o olho bate primeiro | decisão / orientação principal | maior tamanho, peso 600, `text-foreground`, posição alta no card |
| **Suporte** | contexto que sustenta a decisão | status, progresso, próxima ação | tamanho médio, peso 500, `text-foreground` ou status token |
| **Metadado** | refere mas não compete | data, autor, ID, tag | menor tamanho, peso 400–500, `text-muted-foreground` |

Regra: **um dominante por bloco**. Dois dominantes empatam o olho.
Empate visual = falha de hierarquia.

---

## 2. Eixos de contraste (em ordem de prioridade)

Para criar diferença perceptual, usar os eixos nesta ordem. **Esgotar
o eixo anterior antes de passar ao próximo.**

1. **Tamanho** (17 vs 14 vs 12) — eixo mais forte; resolve 70% dos casos.
2. **Peso** (600 vs 500 vs 400) — refina dentro do mesmo tamanho.
3. **Cor de texto** (`foreground` vs `muted-foreground` vs status token) — separa primário de secundário.
4. **Superfície** (`background` vs `card` vs `muted`) — agrupa, não destaca elemento individual.
5. **Espaçamento** (margem, padding) — agrupa visualmente; vazio é hierarquia.
6. **Cor de acento** (laranja KL, status crítico) — **último recurso**, disciplinado.
7. **Borda/divisor** — só hairline; nunca eixo principal.

Anti-padrão: usar cor de acento como **primeiro** eixo. Se a tela
precisa de laranja para se entender, está errada — refazer tamanho/peso.

---

## 3. Laranja — função estrita

Laranja KL (`--primary`) é semântico. Marca **uma** das três coisas:

- **Ação** (CTA primário da tela, 1 por tela).
- **Pendência** (algo depende do usuário: status chip, dot).
- **Estado ativo** (item selecionado em nav/tab — apenas indicador, não fundo).

Veto absoluto:

- Laranja em link, hover, foco, sucesso, positivo, neutro, decorativo.
- Mais de **1 ponto de laranja por superfície visível** (1 viewport).
  Se há CTA laranja, status pendente vira `text-amber-foreground` ou
  similar do design system; nunca dois laranjas competindo.
- Background laranja em card inteiro. Laranja é ponto, não área.
- Laranja em ícone decorativo (do tipo "vamos animar com vida").
- Laranja em badge de contagem positiva ("5 documentos novos") → vira
  dot neutro ou chip muted.

Quando laranja perde função, vira ruído. Quando vira ruído, perde poder.

---

## 4. Texto — divisão por carga semântica

Cada peça de texto carrega **uma** das três cargas. Misturar quebra
scanning:

- **Decisão** → `text-foreground`, peso 600, tamanho dominante (17/14).
  Ex.: nome da obra, título do chamado, valor de status crítico.
- **Contexto** → `text-foreground` ou `text-foreground/80`, peso 500,
  tamanho médio (14/13). Ex.: descrição curta, próximo evento.
- **Referência** → `text-muted-foreground`, peso 400–500, tamanho menor
  (12/11). Ex.: data, autor, ID, contagem.

Veto:

- Texto secundário em peso 600 (parece dominante sem ser).
- Metadado em `text-foreground` puro (compete com decisão).
- Texto de decisão em `text-muted-foreground` (cliente não escaneia).
- Texto descritivo longo (>2 linhas) em qualquer card; vai pra L2/L3.

---

## 5. Cards — peso visual e igualdade

### Cards de mesma classe

Cards que representam **a mesma entidade** (obras, chamados, documentos)
têm **peso visual idêntico**:

- Mesma superfície (`bg-card`).
- Mesma borda (hairline `border-border`).
- Mesma estrutura (dominante + 1 métrica + status + ação).
- Mesma altura aproximada (variação ≤8px).
- Mesma densidade interna.

Nenhum card "rouba" o olho sem motivo operacional.

### Cards com destaque operacional

Quando um card carrega **risco, pendência ou próxima ação**, o destaque
é mínimo e funcional:

| Sinal operacional | Como destacar | Como NÃO destacar |
|---|---|---|
| Próxima ação recomendada | dot 6px laranja à esquerda do título + label "Próxima ação" | fundo laranja, borda colorida grossa, ícone gigante |
| Pendência (depende de mim) | chip de status com `text-primary` à esquerda | card inteiro laranja, glow, animação |
| Risco / atenção necessária | chip `text-amber-foreground` + ícone 14px `AlertCircle` | borda vermelha, fundo vermelho, ícone piscando |
| Atrasado | chip `text-destructive` + label "Acima do prazo" | strikethrough, ícone X gigante, alarme |

Máximo **1 card destacado por viewport**. Mais que isso, destaque vira
fundo perceptual e perde função.

---

## 6. Status tokens — paleta semântica

Cores de status são tokens definidos no design system, **nunca**
hardcoded:

| Token | Uso | Quando |
|---|---|---|
| `text-primary` (laranja KL) | ação, pendência, ativo | pendência do cliente, CTA, tab ativa |
| `text-amber-foreground` | atenção | risco moderado, atrasado leve |
| `text-destructive` | crítico | acima do prazo, erro, ação destrutiva |
| `text-success-foreground` (ou green token) | confirmado | aprovado, concluído |
| `text-muted-foreground` | neutro / metadado | informação secundária |

Aplicação em **texto e ícone**, não em fundo. Background colorido só em
toast/snackbar muito específico — e mesmo assim, fundo muted + ícone
colorido é preferível.

---

## 7. Dark mode — calibração perceptual

Calibração específica para `[data-theme="dark"]` em mobile (complemento
de mobile-dark-mode-depth):

### Texto

- Massa de texto longo (>3 linhas): peso **500** (não 600). Tipografia
  clara em peso alto cansa rápido em baixa luminosidade.
- Títulos hero 17/600 mantêm 600, mas com `tracking-[-0.01em]` para
  reduzir percepção de peso.
- Texto principal: `text-foreground` ≠ branco puro. Token usa cinza
  muito claro (≥ 88% luminância) — nunca `#fff`.
- Texto secundário: `text-muted-foreground` calibrado em 65–70%
  luminância. Não cair abaixo de AA contra `bg-card`.
- Placeholder: `placeholder:text-muted-foreground/70`. Nunca abaixo de
  AA-large.

### Superfícies

- Hierarquia por **steps de 3–6% luminância** (Black Haze): background
  → card → secondary → popover → dialog.
- Bordas: hairline 1px `border-border`. **Nunca** `border-2` ou
  border colorida grossa em mobile.
- Shadows: vetadas em mobile. Dialog usa `bg-black/60` overlay; sheet
  usa hairline border + step de superfície.

### Acento

- Laranja em dark: mantém saturação, **reduz brilho** (1 ponto por
  viewport, sempre).
- Status tokens em dark: usar variantes `-foreground` calibradas; não
  usar puro `red-500`/`green-500`.

### Iconografia

- Ícones decisão: `text-foreground` (mesmo peso do título adjacente).
- Ícones contexto: `text-muted-foreground`.
- Ícones de status: token semântico (`text-primary`, `text-destructive`).
- Sem ícones decorativos sem função.

---

## 8. Scanning ocular — padrão de leitura

Mobile lê em **F invertido** (canto superior esquerdo → linha → próxima
linha abaixo). Estruturar cards/itens nesta ordem:

```
[ícone ou dot 6px]  Dominante (decisão)         [ação à direita]
                    Suporte (contexto)
                    Metadado · Metadado
```

- Dominante começa **na linha 1**, não na linha 2.
- Ação primária à direita da linha 1, alinhada com dominante.
- Suporte abaixo, indentado se houver ícone à esquerda.
- Metadados na linha de baixo, separados por `·` (não pipe `|`,
  não vírgula).

Em listas longas, **alinhar elementos verticalmente entre itens**
(ícone, status chip, metadado em colunas implícitas) acelera scanning.

---

## 9. Empty state perceptual

Empty state respeita a mesma hierarquia: ícone pequeno (20px,
`text-muted-foreground`) + título 14/600 + texto 12/500 muted + CTA
ghost opcional. Nunca compete com conteúdo real.

Detalhes em mobile-empty-loading-error-states.

---

## 10. Por tela — elemento dominante esperado

| Tela | Dominante | Suporte | Metadado |
|---|---|---|---|
| Resumo | "Próxima ação" + obra em destaque | chips de pendência | última atualização |
| Obras (lista) | nome da obra | status + % progresso | próximo evento |
| Obra detalhe | status + % progresso (no hero) | próxima ação | responsável, datas |
| Aprovações | tipo + obra | prazo + "depende de mim" | solicitante |
| Aprovação detalhe | descrição da decisão | botões sticky bottom | anexos, histórico |
| Chamados | título do chamado | status + "atualizado há Xh" | canal, responsável |
| Chamado detalhe | última mensagem | input bar fixo | thread anterior |
| Documentos | nome do documento | tipo + data | tamanho, versão |
| Atualizações | título do evento | tipo + "há Xh" | obra, autor |
| Mais | linha clicável | label | — |

Validar tela por tela: bate o olho — quem é o dominante? Se há dúvida,
hierarquia falhou.

---

## 11. Anti-padrões perceptuais

- 2+ títulos do mesmo tamanho/peso no mesmo bloco.
- Metadado em `text-foreground` puro.
- Laranja em sucesso ou link.
- Borda colorida grossa para destacar card.
- Card com fundo de acento (laranja/vermelho/amarelo).
- Ícone decorativo competindo com título.
- Texto longo em peso 600.
- Sombra para criar hierarquia.
- Status só por cor, sem label textual (acessibilidade).
- Tudo no mesmo peso ("estética calma" virou ausência de hierarquia).
- Hierarquia depende de animação para se entender.

---

## 12. Checklist de PR (hierarquia perceptual)

- [ ] Um dominante claro por bloco/card
- [ ] Eixos de contraste usados em ordem (tamanho → peso → cor → superfície)
- [ ] Laranja em ≤1 ponto por viewport, com função (ação/pendência/ativo)
- [ ] Texto de decisão em `text-foreground` + 600
- [ ] Metadado em `text-muted-foreground` + 400–500
- [ ] Cards de mesma classe com peso visual idêntico
- [ ] Card destacado (risco/pendência) usa dot/chip, não fundo nem borda grossa
- [ ] Status sempre como token + label textual (não só cor)
- [ ] Dark mode: massa de texto em peso 500, hairline borders, sem shadow
- [ ] Dominante na linha 1 (canto superior esquerdo do bloco)
- [ ] Ação primária à direita da linha 1
- [ ] Nenhum elemento decorativo competindo com decisão

Falhou 1 → não aprovado.
