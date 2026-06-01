---
name: Mobile Dark Mode & Surface Depth
description: Contrato de profundidade visual e camadas de superfície no dark mode mobile. Reconcilia spec externa (rim light, inner border, shadows em sheet) com o DS travado (no shadows, Black Haze gray, 6px radius). Vale para todo mobile (<768px) em dark. Complementa Anti-AI UI Rules e Mobile Card Density.
type: design
---

# Dark mode mobile — profundidade e superfícies

Profundidade no KL Control vem de **contraste de cinza (Black Haze) + hairline border**, não de sombra. Esta regra reconcilia a spec externa "shadows profundas em modais/sheets, rim light, inner border" com o DS travado.

## Stack de superfícies (dark)

Camadas, do mais ao fundo para o mais acima. Cada uma se distingue da anterior por **1 step de cinza** (Black Haze) — não por sombra.

| Camada | Token | Uso |
|---|---|---|
| `background` | `--background` (mais escuro) | Fundo da viewport, área sob bottom-nav |
| `card` | `--card` (+1 step) | Cards principais de conteúdo, listas |
| `secondary` / `muted` | `--secondary` (+2 steps) | Cards aninhados, áreas dentro de card, skeleton |
| `popover` | `--popover` (+2–3 steps) | Dropdown, menu, tooltip |
| `dialog` | `--card` ou `--popover` | Modal (Dialog do Radix) — overlay escuro garante separação |
| `bottom-nav` | `--card` | Fundo da nav inferior, mesma camada de card |
| `input` | `--background` ou `--card` | Campos; manter contraste com card pai |

Diferença entre camadas deve ser **perceptível mas calma**: ~3–6% de luminância entre steps. Nunca dois cards adjacentes com mesmo fundo sem separator.

## Bordas (hairline)

- **Padrão**: `border border-border` (1px, opacity controlada pelo token `--border`)
- **Dark**: `--border` levemente mais claro que `--card` (rim light implícito) — separa sem peso
- **Inner border / divisor interno**: `border-t border-border/60` ou `divide-y divide-border/60` (60% de opacidade) — divide seções dentro de um mesmo card sem dobrar peso
- **Borda forte** (`border-2`, cores saturadas): **VETO** em mobile. Cria peso visual de UI dos anos 2010.
- **Border esquerda colorida grossa** (≥3px): **VETO** travado em [No Thick Colored Borders](mem://design/no-thick-colored-borders).

### Quando usar borda
- Card principal de conteúdo: sim, hairline externo
- Card aninhado dentro de outro card: **não** — usar mudança de fundo + separator interno
- Dialog/popover: sim, hairline externo (o overlay escuro já isola)
- Input/textarea: sim, hairline (foco com `ring-1 ring-ring`, não border colorida)
- Item de lista: **não** — usar `divide-y divide-border/60` no container

## Sombras

- **Regra travada DS**: sem sombra para profundidade. Mantida.
- **Reconciliação da spec externa "shadows profundas em modais/sheets"**: o Dialog do Radix já tem overlay `bg-black/60` que cria separação cinematográfica suficiente. **Não adicionar `shadow-xl` em DialogContent.**
- Única sombra aceita em mobile: sombra **funcional** do `MobileBottomNav` para separá-lo do conteúdo sob scroll — `shadow-[0_-1px_0_0_hsl(var(--border))]` (linha hairline, não blur). Já aplicado via border-top.
- **Veto absoluto**: `shadow-md`, `shadow-lg`, `shadow-2xl`, `drop-shadow`, glows coloridos.

## Rim light (controlado)

Rim light = a borda hairline em si, lida como reflexo da luz ambiente. Para reforçar **uma camada importante** sem sombra:
- `border border-border` + fundo `--card` 1 step acima do contêiner
- Em superfícies críticas (dialog, popover), o `--border` pode ser 1 step mais claro que o normal — já tratado nos tokens, não customizar por componente
- **Veto**: rim light branco saturado, gradient border, glow.

## Contraste em elementos secundários

| Elemento | Token / cor | Contraste mínimo |
|---|---|---|
| Texto principal | `text-foreground` | AA (4.5:1) |
| Texto secundário (meta, label) | `text-muted-foreground` | AA (4.5:1 sobre `--card`) |
| Placeholder | `placeholder:text-muted-foreground/70` | AA-large (3:1) |
| Disabled | `text-muted-foreground/50` | sem contraste mínimo, mas legível |
| Ícone funcional | `text-muted-foreground` | AA-large |
| Ícone ativo | `text-foreground` ou `text-primary` | AA |
| Border hairline | `--border` | visível sem dominar (~10% de contraste com fundo adjacente) |
| Progress bar trilho | `bg-secondary` | step acima do card |
| Progress bar preenchido | `bg-foreground` ou `bg-status-*` | AA-large contra trilho |
| Status chip fundo | `bg-status-*/15` | suficiente para legibilidade do texto |
| Status chip texto | `text-status-*` | AA contra o fundo do chip |

**Veto:** texto cinza-sobre-cinza < AA. Placeholder igual à cor da label. Border invisível (`--border` quase igual a `--card`).

## Laranja KL (accent)

- **Apenas** em: CTA primário único da tela, status crítico (atenção/risco), ícone de pendência ativa na bottom-nav, badge de não-lido.
- **Veto**: laranja em link, em hover de card, em texto comum, em status "ok/positivo", em ícone decorativo, em borda de card normal.
- Por tela: **máximo 1 elemento laranja** simultâneo. Se há badge laranja na nav, o CTA da tela é ghost.
- Em dark, laranja já é saturado o suficiente — **não** aumentar (`text-primary` puro, sem `brightness` ou `saturate` extra).

## Tabs, bottom-nav, inputs no dark

- **Tabs**: item ativo = `text-foreground` + underline 2px `bg-foreground` (ou `bg-primary` apenas quando a tab representa o portal/role ativo). Inativo: `text-muted-foreground`. Sem caixa, sem pill grande.
- **Bottom-nav**: já especificado. Item ativo = ícone + label `text-primary` (laranja); inativo `text-muted-foreground`. Sem pill animado, sem indicador colorido espesso.
- **Inputs**: fundo `bg-background` ou `bg-card` (1 step abaixo do card pai), border hairline, foco `ring-1 ring-ring` (offset 0). Sem glow.
- **Toggle/Switch**: trilho ativo `bg-primary`, inativo `bg-secondary`. Sem gradient.

## Progress bars

- Altura: 1.5–2px (mobile). Mais que isso vira barra de carregamento dos anos 2000.
- Trilho: `bg-secondary`. Preenchimento: `bg-foreground` (default), `bg-status-warning` quando em atenção, `bg-status-risk` quando crítico, `bg-status-success` ao concluir.
- Sem listras animadas, sem gradient.

## Floating elements (toast, tooltip, popover)

- Toast: `bg-popover` + hairline border, slide curto, sem sombra. Posicionado no topo (não na thumb-zone de ação).
- Tooltip: `bg-popover` + hairline, sem seta colorida.
- Popover: igual a card de conteúdo + hairline. Sem sombra.

## Conflitos resolvidos com a spec externa

| Spec externa | Resolução KL Control |
|---|---|
| "Shadows profundas em modais/sheets" | Vetada. Dialog usa overlay `bg-black/60` que já isola. Sheet não existe (DS proíbe). |
| "Inner borders sutis" | Adotado como `border-t border-border/60` / `divide-y divide-border/60` dentro de cards. |
| "Rim light controlado" | Reinterpretado como hairline border + token `--border` calibrado. Sem glow. |
| "Bordas fortes" | Vetadas. Hairline é a única borda permitida. |
| "Preto proprietário como regra" | Mantido. Tokens Black Haze não mudam. |
| "Não virar neon/gamer/IA" | Reforçado: sem glow, sem gradient, sem shadow, sem saturação extra do laranja. |

## Checklist de revisão (PR mobile dark)

- [ ] Cada camada de superfície difere da anterior por step de cinza, não por sombra
- [ ] Nenhum `shadow-md+` em mobile (exceto hairline funcional da bottom-nav)
- [ ] Border é sempre hairline (`border`, nunca `border-2`)
- [ ] Sem card aninhado com mesma cor + border duplicado
- [ ] Laranja em ≤ 1 elemento por tela
- [ ] Texto secundário passa AA contra fundo do card
- [ ] Placeholder ≥ AA-large
- [ ] Progress bar ≤ 2px de altura, sem gradient/listras
- [ ] Foco em input usa ring 1px, não border colorida
- [ ] Dialog/popover sem `shadow-*`, apenas border + overlay
- [ ] Sem glow, sem gradient decorativo, sem rim light branco