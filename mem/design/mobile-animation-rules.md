---
name: Mobile Animation Rules
description: Regras de animação para o portal mobile — reconcilia specs externas com DS travado e Anti-AI
type: design
---

# Regras de animação mobile (KL Control)

Reconciliação de specs externas de animação com o DS travado (6px radius, sem sombra), Anti-AI (sem decoração gratuita) e o Animation System já existente (GSAP intros, Framer rotas/dialogs, Tailwind hover/active).

## Permitido

- **Tap feedback**: `active:scale-[0.96] transition-transform duration-75` em todo touchable (botões, cards clicáveis, list items). Retorno implícito ao soltar.
- **Skeleton loader**: `animate-pulse` (~1.4s loop) antes do data carregar. Forma do skeleton = forma do card final, mesmo radius 6px.
- **Entrance de lista/cards (primeiro mount apenas)**: `animate-fade-in` com stagger 60ms via `style={{ animationDelay: \`${i*60}ms\` }}`. Máximo 8 itens animados; resto entra estático. NÃO reaplicar em re-render, filtro, paginação ou navegação interna.
- **Momentum scroll**: nativo. `overflow-x-auto snap-x snap-mandatory` em carrosséis horizontais. `-webkit-overflow-scrolling: touch` é no-op em iOS moderno — não adicionar.
- **Rota / Dialog**: Framer Motion conforme Animation System (fade + slide curtos, 240–280ms).

## Vetado

- **KPI counter animado** (number tick / easeOutExpo de 0 → valor). Atrasa leitura, parece IA decorativa. Número aparece estático; só o card faz fade-in.
- **Spring exagerada** (stiffness 300 / damping 28 com translateY 20px+) em entrada de cards. Reduzir a `fade-in` 240ms ease-out + translateY ≤ 4px.
- **Stagger em re-renders, filtros, troca de aba, paginação**. Stagger é só boas-vindas, não pode ser ruído recorrente.
- **Animações infinitas decorativas** (shimmer em tudo, glow pulsante, float). Pulse só em skeleton.
- **Parallax, scroll-jacking, scale-on-scroll** em mobile.
- **Bounce / overshoot** em tap feedback (scale > 1 no retorno).

## Durações canônicas

| Caso | Duração | Curva |
|---|---|---|
| Tap | 75–80ms | ease-out (CSS default ok) |
| Hover desktop | 150–200ms | ease-out |
| Fade-in card | 240ms | ease-out |
| Skeleton pulse | 1.4s loop | ease-in-out |
| Rota / Dialog | 240–280ms | Framer default |
| Stagger entre itens | 60ms | — |

## Matriz de feedback por superfície (mobile)

Reconcilia a spec externa "120–160ms pressed / 220–260ms sheet / 180–220ms dialog / 80–120ms tooltip" com o DS travado. Onde houve conflito com regra existente, o valor abaixo prevalece.

| Superfície | Duração | Curva | Notas |
|---|---|---|---|
| Pressed (botão, card, list item) | 80ms in / ~120ms out | ease-out | `active:scale-[0.97]` (mais sutil que 0.96 em superfícies grandes). Mantém regra "sem overshoot". |
| Bottom nav (troca de aba ativa) | 150ms | ease-out | Apenas cor/opacity do ícone+label. Sem slide do pill, sem layoutId animado. |
| Tabs / segmented control | 150ms | ease-out | Underline ou bg do item ativo cross-fade. Proibido `motion.div layoutId` que faz o pill "voar". |
| Card hover/active (mobile = active) | 120ms | ease-out | Mudança de `bg-card` → `bg-accent/40`. Sem elevação, sem shadow. |
| Accordion (Radix) | já default | Radix `accordion-down/up` 0.2s | Manter padrão, não custom. |
| Dialog (Radix) | 200ms in / 150ms out | ease-out | `animate-fade-in` + `scale-in` já no tailwind config. Interrompível (Radix lida). Drawers proibidos por DS — só Dialog. |
| Sheet/Popover lateral (quando inevitável) | 240ms | ease-out | Só desktop. Mobile usa Dialog. |
| Tooltip / hint | 100ms | ease-out | Delay de abertura 300–400ms (Radix default ok). |
| Toast | 200ms in / 150ms out | ease-out | Slide curto (≤ 8px) + fade. |
| Menu / Dropdown (Radix) | 150ms | ease-out | Default Radix; não customizar. |

## Princípios de feedback mobile

- **Imediatismo > suavidade.** Resposta visual deve aparecer no `touchstart`, não esperar `click`. Tailwind `active:` já cobre isso.
- **Interrompível.** Nenhuma animação trava o próximo input. Evitar `pointer-events: none` durante transição de < 250ms.
- **Física sutil, não cinemática.** Translate ≤ 8px, scale entre 0.97 e 1.0, opacity 0 → 1. Nada de bounce, overshoot, spring elástica.
- **Uma animação por evento.** Tocar um card = só o card reage. Não animar o container, o ícone e o label ao mesmo tempo.
- **Sem animação decorativa em estado idle.** Idle é silêncio. Pulse, glow, float e shimmer fora de skeleton ficam vetados.
- **Bottom nav nunca anima posição.** Só o estado visual do item ativo muda (cor/opacity), nunca um pill que desliza.

## Conflitos resolvidos com a spec externa

- "Pressed 120–160ms" → reduzido para **80ms in / 120ms out**. 120ms+ em pressed parece laggy em mobile real.
- "Sheet 220–260ms" → **Sheet/Drawer está vetado pelo DS**. Usar Dialog (200ms).
- "Dialog 180–220ms" → adotado **200ms in / 150ms out** (saída sempre mais curta que entrada).
- "Sensação física" → interpretado como translate/scale curtos com ease-out, **não como spring**. Spring continua vetado conforme regra anterior.
## Checklist de revisão

Antes de mergear animação mobile, confirmar:
- [ ] Nenhum número está sendo "contado" da origem até o valor final
- [ ] Stagger só dispara no primeiro mount da tela
- [ ] Tap feedback ≤ 80ms, sem overshoot
- [ ] Skeleton respeita radius 6px e shape do card final
- [ ] Sem `animate-*` infinito fora de skeleton
