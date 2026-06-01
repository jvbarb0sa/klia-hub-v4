---
name: Mobile Quick Actions & Operational Shortcuts
description: Contrato de ações rápidas mobile do Portal Cliente (/client/* <768px). Define ação primária, secundárias e terciárias por tela, regras de CTA persistente, menus contextuais e redução de taps sem aumentar ruído.
type: design
---

# Mobile Quick Actions & Operational Shortcuts — `/client/*` (<768px)

Escopo: Portal do Cliente em viewport <768px. Reduz nº de taps para a próxima ação provável, sem inflar a UI. Complementa: `mobile-thumb-ergonomics`, `mobile-overlays-contract`, `mobile-perceptual-hierarchy`, `mobile-directive-kl-control`.

## Princípio

A interface antecipa **a próxima ação provável** e a coloca **perto, clara e segura**. Tudo o mais entra em menu contextual. Regra: **1 ação primária visível por tela**, **0–2 secundárias**, **resto em "⋯"**.

## Hierarquia de ações (3 níveis)

- **Primária (P1):** ação mais provável e/ou crítica do contexto. Visível, com peso visual. Máx. 1 por tela.
- **Secundária (P2):** apoio frequente. Ghost/outline ou ícone com label curto. Máx. 2 por tela.
- **Terciária (P3):** raras, administrativas, exploratórias. Sempre em `DropdownMenu` (⋯) ou Bottom Sheet.

Proibido: 3+ botões competindo no mesmo card/header. CTAs flutuantes (FAB) genéricos. Ícones sem label em ações destrutivas.

## Mapa por tela

### Resumo (`/client`)
- **P1 contextual:** "Continuar próxima ação" — botão único no card de próxima ação (varia: aprovar / responder chamado / ver documento).
- **P2:** "Ver obra" (card de obra ativa, tap no card inteiro), "Ver aprovações pendentes" (chip no header da seção).
- **P3 (⋯ do header):** abrir chamado, ver atualizações recentes, ir para documentos.
- **Sem FAB.** A próxima ação vive **dentro** do card, não flutuando.

### Obras lista (`/client/obras`)
- **P1:** tap no card → push para detalhe.
- **P2:** filtro (ícone no header, abre Bottom Sheet).
- **P3:** nenhuma por item. Card é o alvo; ações vivem no detalhe.

### Obra detalhe (`/client/obras/:id`)
- **P1:** "Abrir chamado sobre esta obra" — botão sticky bottom apenas se houver pendência ativa ou tab "Chamados" vazia. Caso contrário, ausente.
- **P2:** tabs/segmented "Resumo · Atualizações · Documentos · Chamados".
- **P3 (⋯ header):** compartilhar resumo, ver cronograma completo.
- Cada tab tem sua própria P1 contextual (ex.: Documentos → "Filtrar" como P2; sem P1 fixa).

### Aprovações lista (`/client/aprovacoes`)
- **P1:** tap no card → detalhe.
- **P2:** filtro por status (chip-row no topo, não Sheet).
- **P3:** nenhuma por item.

### Aprovação detalhe (`/client/aprovacoes/:id`)
- **Sticky bottom dual-action (exceção justificada):** `[Reprovar (ghost destructive)] [Aprovar (primary)]`. Esta é a única tela que recebe **dois CTAs persistentes** — a decisão é o motivo único da tela.
- **P2 inline (acima do sticky):** "Ver anexo" (chip com ícone), "Comentar" (chip).
- **Reprovar** abre **Dialog** com `Textarea` obrigatório (motivo) → confirma. **Aprovar** abre **Dialog** de confirmação curta ("Confirmar aprovação?"). Ambos passam por `saving → confirmed` (ver `mobile-state-trust`).
- **P3 (⋯ header):** copiar link, ver histórico de versões.

### Chamados lista (`/client/chamados`)
- **P1:** "Abrir chamado" — botão único no header (não FAB; integrado, lado direito do título).
- **P2:** filtro (Bottom Sheet via ícone no header).
- **P3:** nenhuma por item. Tap no card → detalhe.

### Chamado detalhe (`/client/chamados/:id`)
- **P1:** **composer fixo no bottom** (input + botão enviar). Este é o CTA persistente — responder é a ação dominante.
- **P2 dentro do composer:** ícone de anexo (`Paperclip`) à esquerda do input. Abre Bottom Sheet "Anexar de…" (galeria, arquivos, câmera).
- **P3 (⋯ header):** alterar status (apenas se permitido pelo backend; abre Bottom Sheet com opções), fechar chamado (Dialog destrutivo), ver detalhes da obra vinculada.
- Status só aparece no menu quando `permissions.canChangeStatus === true`. Nunca mostrar opção desabilitada.

### Documentos (`/client/documentos`)
- **P1:** tap no card → preview/abrir.
- **P2:** segmented control "Vigentes · Arquivados", filtro (Sheet).
- **P3 por item (⋯ no card):** compartilhar (Sheet), baixar, ver versões.
- **Sem upload do cliente** nesta rota (regra de negócio existente).

### Atualizações (`/client/atualizacoes`)
- **P1:** tap no item → contexto (obra/chamado/aprovação relacionado).
- **P2:** filtro por tipo (chip-row).
- **P3:** nenhuma. Feed é leitura.

### Mais (`/client/mais`)
- **P1:** nenhuma. Lista é navegação.
- **P2:** itens de lista: Perfil, Preferências, Notificações, Suporte, Sair.
- **Sair** sempre em item separado no final, com `text-destructive`. Confirmação via Dialog ("Sair da conta?"). Nunca direto.
- **P3:** versão do app no rodapé (texto, não tap).

## Regras de CTA persistente (sticky bottom)

CTA sticky bottom é permitido **apenas** quando:
1. A tela tem **uma única ação dominante esperada** (ex.: composer de chamado, decisão de aprovação).
2. O usuário pode passar tempo lendo conteúdo e precisa do CTA sempre acessível.
3. A ação **não** está disponível em outro lugar óbvio da tela.

Proibido sticky bottom em: listas, Resumo, Documentos, Atualizações, Mais. Listas não precisam de CTA flutuante — a ação é o próprio item.

**Sticky bottom specs:** `h-14`, `bg-background/95 backdrop-blur`, `border-t border-border`, `px-4`, `pb-[env(safe-area-inset-bottom)]`, **acima** da bottom-nav (z-index ordem: nav → sticky CTA). Quando teclado abre, o sticky sobe com o teclado (não fica escondido).

## Regras de menu contextual (⋯)

- Header do detalhe pode ter **1 botão "⋯"** à direita do título. Abre `DropdownMenu` (≤6 itens) ou Bottom Sheet (7+).
- Card de item pode ter "⋯" **apenas em Documentos**. Em Obras/Chamados/Aprovações, o card inteiro é o alvo; ações vivem no detalhe.
- Ações destrutivas em menu → `text-destructive` + ícone + abre Dialog de confirmação.
- Itens desabilitados nunca aparecem — são omitidos.

## Anti-padrões (vetar em PR)

- FAB redondo flutuante (Material-style) em qualquer rota.
- 2 CTAs primários competindo (exceto Aprovação detalhe).
- Botão "Editar/Salvar/Cancelar" trio em header — usar autosave ou Dialog.
- Ícone-só sem `aria-label` ou tooltip em ação destrutiva/crítica.
- Repetir mesma ação em header + sticky + card.
- Menu "⋯" com itens que duplicam o que já está visível.
- Sticky CTA em lista que não tem ação dominante de tela.
- "Compartilhar / Exportar / Imprimir" empurrados como P1 — sempre P3.

## Redução de taps — checklist por fluxo

- Aprovar item visto na home: 2 taps (card próxima ação → Aprovar).
- Responder chamado novo: 2 taps (notificação/atualização → composer focado).
- Abrir chamado sobre obra: 2 taps (obra detalhe → sticky "Abrir chamado", pré-preenchido).
- Ver documento vigente: 2 taps (Documentos → card).
- Sair: 3 taps (Mais → Sair → Confirmar). Aceitável por ser destrutivo.

Se um fluxo crítico exigir >3 taps, é falha de arquitetura — escalar para revisão.

## PR checklist (binário)

- [ ] Tela tem no máximo 1 P1 visível (exceção: Aprovação detalhe).
- [ ] Tela tem no máximo 2 P2 visíveis.
- [ ] Resto está em "⋯" (DropdownMenu ou Sheet).
- [ ] Sticky bottom só existe nas telas permitidas.
- [ ] Nenhum FAB flutuante.
- [ ] Nenhuma ação destrutiva direta — sempre Dialog de confirmação.
- [ ] Ações desabilitadas são omitidas, não exibidas em estado disabled.
- [ ] Ícones-só têm aria-label.
- [ ] Fluxos críticos ≤2 taps a partir do ponto natural de entrada.
- [ ] CTA sticky respeita env(safe-area-inset-bottom) e sobe com teclado.
- [ ] Mesma ação não aparece duplicada em header + sticky + card.
- [ ] "Sair" exige Dialog de confirmação.
