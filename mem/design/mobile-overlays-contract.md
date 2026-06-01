---
name: Mobile Overlays Contract (Sheets, Dialogs, Menus, Popovers)
description: Contrato mobile KLIA HUB de overlays — quando usar Bottom Sheet, Dialog, DropdownMenu, Popover; reconciliação com a regra core "NEVER use Drawers"
type: design
---

# Mobile Overlays — `/client/*` (<768px)

Overlays mobile precisam parecer **extensão do sistema operacional**,
não componente web adaptado. Este documento define qual overlay usar
para cada caso, reconciliando com a regra core travada.

Aplica em conjunto com mobile-spatial-choreography, mobile-thumb-ergonomics,
mobile-progressive-disclosure e mobile-directive-kl-control.

---

## 0. Reconciliação com a regra core

Regra core travada: **"UI Layout: NEVER use Drawers. ALWAYS use Dialogs."**

Essa regra nasceu contra **Drawers como navegação** (drawer lateral
estilo hambúrguer, ou bottom-sheets persistentes substituindo páginas)
e contra **drawers como conteúdo principal**. Não proíbe sheets
contextuais efêmeros em mobile.

Decisão de reconciliação (vale para todo `/client/*` mobile):

- **Dialog** continua sendo o padrão para qualquer **decisão**
  (confirmação, destrutiva, bloqueante, formulário).
- **Bottom Sheet** é permitido como **exceção controlada** para
  ações **contextuais, exploratórias e efêmeras** (filtros, menus
  de ação do item, escolha de opções). Nunca para conteúdo
  persistente, navegação ou decisão crítica.
- **Drawer lateral** (lateral sliding nav) → **proibido**, em mobile
  e desktop. Sem exceção.

Esta reconciliação é canônica. Em conflito futuro, este documento
prevalece sobre interpretações isoladas da regra core.

---

## 1. Matriz de decisão — qual overlay usar

| Caso de uso | Overlay | Por quê |
|---|---|---|
| Confirmar ação destrutiva (excluir, recusar, sair) | **Dialog** | decisão bloqueante, foco obrigatório, ação irreversível |
| Confirmar decisão de aprovação | **Dialog** | decisão crítica, registro de intenção |
| Formulário curto bloqueante (renomear, mudar status) | **Dialog** | exige conclusão antes de prosseguir |
| Filtro de lista (Obras, Documentos, Chamados) | **Bottom Sheet** | exploratório, multi-toque, descartável |
| Menu de ações do item (`...` por linha) | **DropdownMenu** | 2–6 opções rápidas, ancoradas no trigger |
| Menu de ações do item com 6+ opções ou agrupado | **Bottom Sheet** | DropdownMenu fica longo; sheet acomoda melhor |
| Anexar arquivo (escolher fonte: câmera, galeria, drive) | **Bottom Sheet** | escolha exploratória de origem |
| Escolher 1 entre N opções (status, responsável, obra) | **Bottom Sheet** | lista rolável, toque fácil |
| Compartilhar | **Bottom Sheet** | menu nativo OS-like |
| Trocar de cliente / portal | **Bottom Sheet** | seleção exploratória |
| Tooltip / dica curta | **Popover** | apenas desktop; em mobile, vira inline helper |
| Confirmação leve com 1 ação (toast com botão "Desfazer") | **Toast** | efêmero, não-modal |
| Notificação rica com lista | **Bottom Sheet** | leitura + ação |
| Comentar / responder rápido | **Bottom Sheet** | input com teclado, sem perder contexto |
| Detalhe completo de item | **Push route** | não é overlay; é L3 (progressive-disclosure) |

Regras de exclusão dura:

- Popover em mobile → **proibido**. Vira inline helper ou sheet.
- Drawer lateral → **proibido** (regra core).
- Dialog com scroll vertical longo → **proibido**. Vira sheet ou push route.
- Sheet para decisão destrutiva → **proibido**. Vira Dialog.

---

## 2. Bottom Sheet — especificação

### Anatomia

```
┌─────────────────────────────┐
│      ▬▬                     │  ← handle (32×4px, muted-foreground/40)
│                             │
│  Título (14/600)            │  ← header opcional
│  Subtítulo (12/500 muted)   │
├─────────────────────────────┤
│                             │
│  Conteúdo                   │  ← scroll interno se necessário
│                             │
├─────────────────────────────┤
│  [Ação primária h-11]       │  ← sticky bottom dentro do sheet
└─────────────────────────────┘
```

### Regras

- **Handle:** 32×4px, `bg-muted-foreground/40`, radius `rounded-full`,
  topo do sheet com 8px de margem.
- **Altura:** `max-h-[80vh]`, `min-h-[20vh]`. Conteúdo curto fica
  curto; não expandir para encher tela.
- **Largura:** 100% no mobile; em tablet+, `max-w-md mx-auto`.
- **Background:** `bg-popover` (1 step acima do background).
- **Borda:** hairline `border-t border-border` no topo (rim light),
  sem shadow.
- **Radius:** `rounded-t-[12px]` no topo; base reta.
- **Overlay:** `bg-black/40` fade-in 120ms.
- **Safe area:** `pb-[calc(env(safe-area-inset-bottom)+0.75rem)]`.
- **Scroll interno:** quando conteúdo excede, scroll na área do meio;
  header e ação primária ficam fixos.
- **Drag-to-dismiss:** permitido. Snap em fechado se passar 40% da
  altura. Drag bloqueado se houver input com teclado aberto.
- **Tap no overlay:** fecha (exceto se o sheet contém input com
  alteração não-salva → mostra Dialog de descarte).
- **Focus return:** ao fechar, foco retorna ao trigger.
- **Multi-ação:** se houver ação primária fixa, ela fica `sticky bottom`
  dentro do sheet, `h-11`, full-width.

### Animação

- Entrada: `slide-up` 220ms `ease-out` (mobile-spatial-choreography §5).
- Saída: `slide-down` 180ms `ease-in`.
- `prefers-reduced-motion`: fade 80ms.

### Veto

- Múltiplos snap points (`peek` / `half` / `full`) → use 1 altura natural.
- Sheet sobre sheet → proibido.
- Sheet com mais de 1 ação primária → vira push route.
- Sheet persistente (não-dismissable) → vira página.

---

## 3. Dialog — especificação

### Anatomia

- **Posição:** centro vertical e horizontal.
- **Largura:** `max-w-[calc(100vw-2rem)] sm:max-w-md`.
- **Conteúdo:** `max-h-[80vh]`, scroll interno se passar (raro;
  conteúdo longo vira sheet ou push route).
- **Botão fechar:** ícone `X` 20px no canto superior direito,
  alvo 44×44.
- **Ações:** 1 ou 2 botões no rodapé, `h-11`, gap 12px.
  - 2 botões: Cancelar (esquerda, `variant="outline"`), Confirmar
    (direita, `variant="default"`).
  - Destrutivo: Confirmar com `variant="destructive"`.
- **Background:** `bg-background`, hairline `border border-border`.
- **Overlay:** `bg-black/60` fade-in 140ms.
- **Radius:** 6px (regra core).
- **Sem shadow** (regra core); profundidade vem do overlay escuro.

### Regras

- Dialog é **modal real**: foco preso, ESC fecha (desktop), back-button
  fecha (mobile/Android), tap no overlay fecha **só se não houver
  decisão pendente**.
- Confirmação destrutiva: copy direto ("Tem certeza que quer excluir
  X?"), CTA Confirmar usa o **verbo da ação** ("Excluir", "Recusar",
  "Sair"), não "OK".
- Confirmação exata por digitação (mem://ux/safety/deletion-confirmation)
  para deleção de entidades nomeadas.
- Dialog jamais aparece sobre Sheet. Se precisar confirmar dentro de
  Sheet, fecha sheet primeiro (180ms), depois abre dialog (60ms gap).

### Veto

- Dialog para filtro → vira Sheet.
- Dialog para escolher 1 entre muitos → vira Sheet.
- Dialog sem ação primária clara → erro de design.

---

## 4. DropdownMenu — especificação

### Quando

Menu de ações do item (`...` por linha) com **2 a 6 opções**.

### Regras

- Trigger: ícone `MoreHorizontal` 20px, alvo 44×44, ghost.
- Conteúdo: `bg-popover`, hairline border, sem shadow.
- Largura: `min-w-[180px]`, conteúdo dita.
- Item: `min-h-11`, padding `px-3 py-2.5`, ícone 16px à esquerda,
  label 14/500.
- Item destrutivo: `text-destructive`, separado por
  `DropdownMenuSeparator`.
- Ancorado ao trigger; abre acima ou abaixo conforme espaço.
- Animação: `scale-in` 120ms + fade.

### Quando virar Bottom Sheet

- 7+ opções.
- Itens com sub-descrição ou ícone de status (visual rico).
- Necessidade de busca/filtro dentro do menu.

### Veto

- DropdownMenu com input dentro → vira sheet.
- DropdownMenu com mais de 1 destrutivo → revisar; provavelmente
  precisa agrupar em sheet.
- Sub-menu aninhado em mobile → proibido (use sheet ou push route).

---

## 5. Popover — proibido em mobile

Popover é overlay ancorado pequeno, comum no desktop para tooltips,
date pickers, color pickers. Em mobile:

- Difícil tocar (alvo pequeno).
- Posicionamento quebra com teclado.
- Não tem "lar" claro espacialmente.

Substituições:

- Tooltip → **inline helper text** (12/500 muted abaixo do campo)
  ou **Sheet** acionado por botão "?".
- Date picker → **Sheet** com calendário full-width.
- Color picker → **Sheet** com swatches em grid.
- Autocomplete → **Sheet** com busca + lista, ou input com sugestões
  inline (sem popover).

Em desktop (`md:`), Popover continua permitido conforme tokens shadcn.

---

## 6. Toast — efêmero não-modal

Recap (já em mobile-spatial-choreography §8):

- Posição: bottom, **acima** da bottom nav,
  `bottom-[calc(60px+env(safe-area-inset-bottom)+12px)]`.
- Animação: fade + 4px translate-up, 200ms.
- Duração: sucesso 2.5s; erro 4s com "Tentar de novo".
- 1 por vez; novo substitui antigo.
- Pode conter 1 ação ("Desfazer"), `h-9`, alvo 36px com hit-area expandida.
- Sem cor de fundo por status; status indicado por ícone 16px à esquerda.

---

## 7. Coreografia entre overlays

Regras de empilhamento (z-index, mobile-spatial-choreography §1):

```
Z=50  Toast
Z=40  Dialog
Z=30  Sheet
Z=20  DropdownMenu / Popover
Z=10  Tela base
```

- Dialog sobre Sheet → **proibido**. Fecha sheet primeiro.
- Sheet sobre Sheet → **proibido**.
- DropdownMenu sobre Sheet → permitido (item de menu dentro de sheet
  abre dropdown ancorado).
- Toast aparece sobre qualquer camada; nunca bloqueia interação.
- Múltiplos toasts → fila com 1 visível por vez.

---

## 8. Conteúdo dos overlays por tela

### Aprovações
- **Decidir:** sticky bottom no detalhe (não dialog/sheet). Confirmação
  destrutiva (Recusar) abre **Dialog** com motivo opcional.
- **Filtro da lista:** **Bottom Sheet** (status, obra, tipo).
- **Anexos no detalhe:** lista inline; preview abre em push route.
- **Comentar:** **Bottom Sheet** com input + anexo + enviar (sticky).

### Chamados
- **Anexar arquivo:** **Bottom Sheet** (Câmera / Galeria / Arquivo / Drive).
- **Filtro:** **Bottom Sheet** (status, responsável, obra).
- **Encerrar chamado:** **Dialog** de confirmação.
- **Menu do chamado (`...`):** **DropdownMenu** (Marcar como lido,
  Silenciar notificações, Exportar). Excluir só admin → **Dialog**.

### Documentos
- **Filtro de categoria:** **Bottom Sheet** com chips.
- **Menu do documento (`...`):** **DropdownMenu** (Abrir, Baixar,
  Compartilhar, Mover). Excluir → **Dialog** com confirmação por digitação.
- **Compartilhar:** **Bottom Sheet** com link + permissões.

### Obras
- **Filtro de lista:** **Bottom Sheet**.
- **Menu da obra (`...`):** **DropdownMenu** (Favoritar, Silenciar,
  Compartilhar).
- **Trocar tab interna:** sem overlay; segmented control inline.

### Mais / Conta
- **Trocar de cliente:** **Bottom Sheet** com lista de clientes
  (se multi-role).
- **Trocar tema (se existir):** **DropdownMenu** ou inline switch.
- **Sair:** **Dialog** de confirmação ("Sair desta conta?" / "Sair").
- **Notificações por canal:** sub-rota (push route), não overlay.

### Dashboard / Resumo
- **Notificações recentes:** **Bottom Sheet** acionado por ícone `Bell`
  no header.
- **Trocar de cliente (header):** **Bottom Sheet**.

---

## 9. Acessibilidade

- Foco vai pro primeiro elemento focável do overlay ao abrir.
- Foco retorna ao trigger ao fechar.
- `aria-modal="true"` em Dialog; `role="dialog"` em Sheet.
- Botão fechar com `aria-label="Fechar"`.
- Conteúdo do overlay tem heading (`<h2>`) acessível.
- Trap de foco em Dialog (radix faz). Sheet: trap suave (permite tab
  sair só se conteúdo permite — radix Dialog asChild).
- `prefers-reduced-motion`: troca slide/scale por fade curto.

---

## 10. Checklist de PR (overlays)

- [ ] Overlay correto para o caso (matriz §1)
- [ ] Nenhum Popover em mobile
- [ ] Nenhum Drawer lateral
- [ ] Nenhuma Dialog para filtro / escolha múltipla
- [ ] Nenhum Sheet para destrutivo
- [ ] Bottom Sheet com handle, hairline border, safe-area, sem shadow
- [ ] Dialog centrado, max-w-md, sem shadow, hairline border, overlay 60%
- [ ] DropdownMenu com itens 14/500, min-h-11, ícone 16px
- [ ] Ação primária do sheet sticky bottom dentro do sheet
- [ ] Foco retorna ao trigger ao fechar
- [ ] Sem empilhamento Dialog>Sheet ou Sheet>Sheet
- [ ] Animação dentro dos limites (slide 220/180ms, scale 180/140ms)
- [ ] `prefers-reduced-motion` respeitado
- [ ] Verbos de ação no botão de confirmar (não "OK")

Falhou 1 → não aprovado.
