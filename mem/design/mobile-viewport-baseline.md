---
name: Mobile Viewport Baseline
description: Baseline de viewport, safe-area e thumb-zone para mobile (iPhone 15 reference)
type: design
---

# Mobile viewport baseline

Device de referência para QA e design mobile do KL Control.

## Viewport canônico

- **iPhone 15**: 390 × 844 CSS px
- **Safe area top**: 59px (notch/Dynamic Island) → `env(safe-area-inset-top)`
- **Safe area bottom**: 34px (home indicator) → `env(safe-area-inset-bottom)`
- Toda tela mobile deve ser validada nesse viewport antes de mergear.

## Touch targets

- **Mínimo**: 44 × 44 px (Apple HIG hard floor)
- **Preferido**: 48 × 48 px
- Inputs em formulários: `h-11` (44px) + `text-base` (16px) para evitar zoom iOS — já em [Mobile Rules](mem://design/mobile-rules).
- Hit-area pode ser ampliada via padding mesmo se o glifo visual for menor (ícones 20px + padding 12px = 44px tocável).
- Espaçamento mínimo entre dois alvos tocáveis adjacentes: 8px.

## Thumb zone

- **Ações primárias** (CTA, confirmar, enviar, próximo) vivem nos **40% inferiores** da viewport — área alcançável pelo polegar em uso a uma mão.
- **Ações destrutivas / secundárias** (descartar, cancelar, voltar) podem ficar no topo (40% superior).
- **Header e título** = 20% superior (leitura, não toque).
- `MobileBottomNav` (60px) já ancora a zona inferior. CTAs flutuantes que somam altura ali estão **vetados** (ver [Mobile Hierarchy & Density](mem://design/mobile-hierarchy-density)) — CTA fica inline no card relevante, dentro da thumb zone.

## Estrutura recomendada de tela mobile

```
┌─────────────────────────┐ ← safe-area-top (59px)
│ Header (título, voltar) │   ~10–15% — leitura
├─────────────────────────┤
│                         │
│ Conteúdo scrollável     │   ~45–50% — leitura + interação leve
│ (cards, lista, KPIs)    │
│                         │
├─────────────────────────┤
│ Ações primárias inline  │   ~25–30% — thumb zone (decisão)
│ (CTA do card ativo)     │
├─────────────────────────┤
│ MobileBottomNav (60px)  │   navegação
└─────────────────────────┘ ← safe-area-bottom (34px)
```

## Checklist de QA mobile

- [ ] Validado em 390×844 (iPhone 15)
- [ ] Nenhum elemento tocável < 44×44px
- [ ] CTAs primários abaixo da metade da tela
- [ ] Header respeita `env(safe-area-inset-top)`
- [ ] `<main>` tem `pb-[calc(60px+env(safe-area-inset-bottom)+1.5rem)]`
- [ ] Inputs `h-11` + `text-base` (sem zoom iOS)
- [ ] Sem scroll horizontal implícito
