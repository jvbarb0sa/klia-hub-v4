---
name: Mobile Hierarchy Density Rule
description: Regra de densidade hierárquica mobile — máximo 3 níveis hierárquicos visíveis por 100vh + hierarquia reconciliada KL (compatível com DS travado).
type: design
---

# Mobile — Densidade Hierárquica (KL Control)

Regra de auditoria mobile aplicável a /internal/dashboard e /client/dashboard.

## Regra dos 3 níveis / 100vh

Em viewport mobile (390×844), **no máximo 3 níveis de hierarquia visual distintos** podem aparecer simultaneamente na primeira tela (100vh).

Níveis (não somar do mesmo nível):
1. **H1 página + meta** (1 nível)
2. **KPI principal + trend** (1 nível)
3. **Grid de KPIs secundários** (1 nível)
4. **Lista de conteúdo** (1 nível)
5. **CTA primário** (1 nível — ou ausente; nav inferior já é âncora)

Se 4+ aparecem na dobra → cortar/empurrar pra baixo.

## Hierarquia reconciliada (compatível com DS KL)

Substitui specs externos genéricos que pedem hero 30vh, glass, raio 14px, CTA fixo extra.

1. **H1 sóbrio + meta contextual** — H1 22px, meta 12px. Sem hero inflado.
2. **KPI principal** (opcional) — valor 22–26px, eyebrow 11px UPPER, ≤18vh. Trend indicator inline usando tokens `text-status-success/warning/destructive`. Sem 30vh, sem peso 800+.
3. **Grid 2col de KPIs secundários** — cards com borda hairline (`border border-border`), raio 6px, **sem sombra, sem glass**.
4. **Lista vertical** — scroll nativo, items 44pt mínimo, separadores hairline.
5. **CTAs inline** no header do card relevante — **sem CTA fixo extra no bottom** (MobileBottomNav 60px já é a âncora; empilhar dois bottoms quebra a tela).

## Spacing entre blocos

- Gap vertical entre seções de hierarquia distinta no mobile: **gap-7 / space-y-7** (28px).
- Gap entre cards consecutivos do mesmo nível: **gap-3** (12px).
- Desktop preserva densidade atual via `md:gap-5`.

## Vetos

- Hero >18vh, peso >700, valor >32px → veto (Anti-AI + Mobile Directive).
- Glassmorphism em KPI cards → veto (Anti-AI Core).
- Sombra para separação → veto (UI Depth: usar Black Haze contrast).
- Raio ≠6px em qualquer card/CTA → veto (Core DS).
- CTA fixo bottom extra além da MobileBottomNav → veto (colide com âncora 60px).
- Cores cruas (green/red/amber direto) → veto. Usar tokens `status-*` / `destructive`.

## Aplicação

Antes de fechar refino de dashboard mobile, validar contra os 5 níveis e o checklist de vetos.
