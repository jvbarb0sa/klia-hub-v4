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

## Checklist de revisão

Antes de mergear animação mobile, confirmar:
- [ ] Nenhum número está sendo "contado" da origem até o valor final
- [ ] Stagger só dispara no primeiro mount da tela
- [ ] Tap feedback ≤ 80ms, sem overshoot
- [ ] Skeleton respeita radius 6px e shape do card final
- [ ] Sem `animate-*` infinito fora de skeleton
