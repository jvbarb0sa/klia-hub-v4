---
name: Mobile Thumb Ergonomics and Reach Zones
description: Contrato de ergonomia de polegar para KLIA HUB mobile — zonas de alcance, posicionamento de CTAs, separação de ações destrutivas, touch targets e feedback tátil
type: design
---

# Mobile Thumb Ergonomics — `/client/*` (<768px)

Mobile do KLIA HUB é usado em campo, andando, com uma mão, baixa atenção
e pressa. Posicionamento de ações é **decisão de produto**, não de
estética. Uma ação visualmente correta mas ergonomicamente ruim está
errada.

Aplica em conjunto com mobile-rules, mobile-directive-kl-control,
mobile-card-density e mobile-audit-acceptance. Esta regra prevalece em
qualquer conflito sobre **posição** de ação.

---

## 1. Zonas de alcance (modelo do polegar direito, vale espelhado para canhoto)

Dividimos a viewport em 3 faixas verticais:

```
┌─────────────────────────────┐  topo  (0–25% altura)
│  ESTRESSE — alcance ruim    │  só contexto, título, voltar, fechar
├─────────────────────────────┤
│  NEUTRA — alcance médio     │  conteúdo, listas, leitura
│                             │
├─────────────────────────────┤
│  NATURAL — polegar relaxado │  ações primárias, bottom nav, CTAs
└─────────────────────────────┘  base (60–100% altura, + safe-area)
```

Regras de posicionamento:

- **Ação primária frequente** → zona natural (terço inferior ou bottom
  bar de ação). Nunca no topo.
- **Voltar / fechar / menu** → topo (ok ficar longe; são raras e o
  usuário aceita esforço).
- **Conteúdo de decisão** (status, número, próxima ação) → zona neutra,
  acima da dobra natural do polegar para leitura sem oclusão.
- **CTA único da tela** → fixo na base via `sticky bottom-0` quando há
  scroll longo, **acima da bottom nav**, com `pb-[env(safe-area-inset-bottom)]`.

---

## 2. Touch targets e espaçamento (mínimos absolutos)

- Alvo tocável: **≥44×44pt** (≥44px CSS no mobile). `size-icon` do
  shadcn é 36px → subir para `min-h-11 min-w-11` quando for tap target
  primário.
- Espaçamento entre alvos adjacentes: **≥8px**. Entre alvos perigosos
  (ex.: Aprovar vs Recusar): **≥16px**.
- Hit-area pode exceder o visual via padding ou `::before` invisível;
  o ícone pode parecer 20px, mas a área clicável precisa ser 44px.
- Linha de lista clicável inteira: `min-h-14` (56px), conteúdo
  `py-3 px-4`.

---

## 3. Posicionamento de ações por tipo

| Tipo de ação | Frequência | Posição | Estilo |
|---|---|---|---|
| Próxima ação recomendada | alta | sticky bottom acima da nav, ou CTA único do card | `Button` primário (laranja) |
| Decidir aprovação | alta | rodapé do detalhe, `sticky` | 2 botões lado a lado, gap ≥16px, destrutivo (Recusar) à esquerda |
| Abrir chamado | média-alta | header da tela `+` icon (44px) **ou** CTA único; nunca os dois | `Button` ghost no header |
| Enviar mensagem | alta (dentro de chat) | input bar fixa na base | botão enviar 44×44, à direita |
| Anexar arquivo | média | dentro do input bar, à esquerda do campo | ícone 24px, alvo 44px |
| Marcar como lido | baixa | swipe ou menu de contexto | nunca CTA primário |
| Excluir / arquivar | rara/perigosa | menu de contexto (long-press ou `...`) | nunca exposta no card, nunca adjacente a CTA primário |
| Voltar | rara | topo esquerdo, 44×44 | ghost icon |
| Fechar dialog | rara | topo direito do dialog, 44×44 | ghost icon |
| Logout | rara/destrutiva | dentro de "Mais" → "Sair" com Dialog de confirmação | nunca no header |

Regra dura: **ações destrutivas nunca ficam na zona natural sem
confirmação**. Excluir, recusar, encerrar, sair → sempre exigem
segundo toque (Dialog).

---

## 4. Separação de ações perigosas vs frequentes

Risco de toque acidental cresce quando ações de impacto oposto ficam
adjacentes. Regras:

- Aprovar e Recusar: **≥16px** de gap, Recusar em `variant="outline"`
  com `text-destructive`, Aprovar em primário. Recusar sempre abre
  Dialog de confirmação.
- Enviar mensagem e Anexar: ambos seguros, podem ficar adjacentes
  com 8px.
- CTA primário e "..." (mais opções): mínimo 12px de gap; "..." sempre
  à direita do CTA.
- Bottom nav e CTA flutuante: **proibido FAB sobre a bottom nav**.
  Se há CTA persistente, ele vira `sticky bottom` acima da nav, não FAB.
- Swipe-to-delete: só com **undo toast 5s**. Sem undo, sem swipe.

---

## 5. Bottom nav — ergonomia

- Altura visual 60px + `pb-[env(safe-area-inset-bottom)]`.
- 5 itens: cada um ocupa 1/5 da largura, alvo inteiro clicável (não
  só o ícone). Ícone 22px centralizado, label 10px/600.
- Item central pode ser o de maior frequência (ex.: Obras), porque
  é o mais alcançável pelos dois polegares.
- Itens das extremidades (índice 1 e 5) ficam em zona menos ergonômica
  para polegar; reservar para acessos menos frequentes (Resumo, Mais).
- Ordem recomendada: **Resumo · Obras · Aprovações · Chamados · Mais**.
  Aprovações no centro porque é decisão pendente.
- Nunca esconder no scroll. Nunca animar reposicionamento.

---

## 6. Sticky CTAs e barras de ação

Quando a tela tem decisão única (Aprovação, Chamado, Documento que
exige assinatura):

```tsx
<div className="sticky bottom-0 inset-x-0 z-30
                bg-background/95 backdrop-blur
                border-t border-border
                px-4 pt-3
                pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
  <Button className="w-full h-11">Aprovar</Button>
</div>
```

- A barra de ação **substitui** a bottom nav nas telas de decisão
  (ex.: tela de revisão de aprovação) — bottom nav some, barra de
  ação assume.
- Em telas de leitura/listagem, bottom nav permanece e CTA fica
  inline no header.
- Nunca empilhar 2 sticky bars + bottom nav (3 camadas inferiores).

---

## 7. Feedback ao toque

- `active:` state obrigatório em todo elemento interativo:
  `active:bg-muted/60 active:scale-[0.99] transition`.
- Haptic feedback (quando disponível via Capacitor): leve em CTAs
  primários e decisão; médio em destrutivas confirmadas.
- Loading no botão: substituir label por `Loader2` 16px + texto
  ("Enviando..."), nunca desabilitar sem feedback visual.
- Disabled: `opacity-50 cursor-not-allowed`, mas adicionar `aria-disabled`
  e, quando houver razão, tooltip ou helper text explicando o porquê.
- Toast de sucesso: 2.5s, canto inferior **acima** da bottom nav,
  hairline border.

---

## 8. Menus de contexto

- Acesso via botão `...` (44×44, ghost, à direita do item).
- Conteúdo via `DropdownMenu` shadcn (nunca Drawer/Sheet).
- Itens com `min-h-11`, ícone 16px à esquerda, label 14/500.
- Destrutivos em `text-destructive`, separados por `DropdownMenuSeparator`.
- Nunca abrir menu por hover; só por tap.
- Long-press como atalho extra é ok, mas nunca como único caminho.

---

## 9. Inputs e teclado

- `h-11` + `text-base` (16px iOS sem zoom).
- Em formulários longos: rolar campo focado para zona neutra, com
  margem de 24px do teclado.
- Botão "Enviar" do form fica em `sticky bottom` acima do teclado
  (ou inline ao final do form com altura suficiente para não colar
  no teclado).
- `inputMode` correto: `numeric` para números, `email` para email,
  `decimal` para valores. Reduz erro de toque.

---

## 10. Veto absoluto

- FAB laranja flutuante sobre conteúdo.
- 2 CTAs primários adjacentes.
- Botão destrutivo como CTA primário sem confirmação.
- Alvo <44px em ação primária.
- Ação importante apenas no topo da tela com scroll longo abaixo.
- Hover-only para revelar ação.
- Swipe destrutivo sem undo.
- Bottom nav + FAB + sticky CTA empilhados.
- Botão "Voltar" no rodapé.
- Dialog de confirmação fora de centro com OK/Cancel invertidos
  (Confirmar sempre à direita, Cancelar à esquerda).

---

## 11. Mapa de correções imediatas (`/client/*`)

- **Aprovações detalhe:** mover Aprovar/Recusar para `sticky bottom`
  com gap 16px, Recusar `outline destructive`, bottom nav esconde
  nessa tela.
- **Chamados:** input de mensagem fixo na base com Anexar (esquerda)
  + Enviar (direita); CTA "Novo chamado" só no header com `+` 44×44.
- **Documentos:** ação "Abrir/Download" como linha clicável inteira
  (min-h-14); `...` à direita para mover/compartilhar/excluir
  (excluir só admin, com Dialog).
- **Obras lista:** card inteiro clicável; "..." opcional à direita
  para favoritar/silenciar.
- **Resumo:** "Próxima ação" como CTA único na zona natural, não
  no topo; pendências abaixo são links discretos, não botões.
- **Perfil/Mais:** "Sair" no fim da lista, com Dialog de confirmação.
- **Bottom nav:** validar ordem Resumo · Obras · Aprovações · Chamados · Mais
  (centro = decisão).

---

## 12. Checklist de PR (ergonomia)

- [ ] CTA primário em zona natural (terço inferior) ou sticky bottom
- [ ] Ações destrutivas exigem 2º toque (Dialog) e ficam separadas das frequentes (≥16px)
- [ ] Todo tap target ≥44×44px
- [ ] Gap mínimo 8px entre alvos; 16px entre opostos
- [ ] Bottom nav nunca escondida; nunca empilhada com FAB
- [ ] Tela de decisão substitui bottom nav por barra de ação
- [ ] `active:` state em todo elemento interativo
- [ ] Loading no botão sem desabilitar mudo
- [ ] Menu de contexto via `...` + DropdownMenu (nunca Drawer)
- [ ] Inputs `h-11` + `text-base` + `inputMode` correto
- [ ] Nenhum FAB sobre bottom nav, nenhum hover-only, nenhum swipe destrutivo sem undo

Falhou 1 → não aprovado.
