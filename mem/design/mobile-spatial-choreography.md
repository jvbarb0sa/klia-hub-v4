---
name: Mobile Spatial Choreography and Context Transitions
description: Contrato de coreografia espacial mobile KLIA HUB — camadas, transições funcionais, continuidade lista→detalhe, retorno previsível, vetos a animação decorativa
type: design
---

# Mobile Spatial Choreography — `/client/*` (<768px)

O usuário precisa sentir **de onde veio, onde está e para onde foi**.
Transições mobile no KLIA HUB são funcionais — não decorativas. Cada
animação reduz incerteza espacial. Se não reduz, sai.

Aplica em conjunto com mobile-directive-kl-control, mobile-rules,
mobile-thumb-ergonomics, mobile-audit-acceptance e o sistema de
animação do projeto (Framer Motion para rotas/dialogs, Tailwind para
hover/active).

---

## 1. Modelo de camadas espaciais

A tela mobile é um stack de 4 camadas, sempre nesta ordem (z-index
crescente):

```
┌─ Z=50  Toast / Snackbar          (efêmero, base)
├─ Z=40  Dialog                     (modal centrado, foco bloqueado)
├─ Z=30  Sheet de ação / Sticky CTA (preso à base, contextual)
├─ Z=20  Detalhe push (route)       (substitui a tela; preserva header)
└─ Z=10  Tela base (route)          (lista, dashboard)
```

Regra: cada camada nova **mantém visível** a anterior quando faz sentido
contextual. Detalhe push **substitui**; Sheet/Dialog **sobrepõe**. Nunca
ter 3 camadas modais empilhadas.

---

## 2. Transições por tipo de navegação

| Origem → Destino | Tipo | Animação | Duração | Easing |
|---|---|---|---|---|
| Bottom nav: tab → tab | troca lateral peer | `fade` cross 120ms | 120ms | linear |
| Lista → detalhe (push) | hierarquia descendente | `slide-in-right` + fade | 240ms | `ease-out` |
| Detalhe → lista (back) | hierarquia ascendente | `slide-out-right` reverso | 200ms | `ease-in` |
| Item → sheet de ação | expansão contextual | `slide-up` da base | 220ms | `ease-out` |
| Sheet → fechado | colapso contextual | `slide-down` para a base | 180ms | `ease-in` |
| Botão → dialog | modal centrado | `scale-in` (95→100) + fade overlay | 180ms | `ease-out` |
| Dialog → fechado | reverso | `scale-out` + fade overlay | 140ms | `ease-in` |
| Toast aparece/sai | efêmero | `fade-in` + 4px translate | 200ms | `ease-out` |
| Skeleton → conteúdo | troca de estado | `fade` 160ms | 160ms | linear |

Hard limit: nenhuma transição **>280ms**. Acima disso vira decorativa.
Mínimo perceptível: 120ms.

`prefers-reduced-motion: reduce` → todas viram `fade` de 80ms ou opacity
instantânea; nenhum translate, nenhum scale.

---

## 3. Bottom nav — troca de aba

- A aba ativa muda **sem reload visual**. Conteúdo faz cross-fade
  curto (120ms).
- Sem slide horizontal entre tabs (induz a ideia de "swipe me leva pra
  outra"); abas são pares, não páginas em sequência.
- Indicador ativo (`text-primary` + label 600) muda instantaneamente,
  sem barra animada.
- Posição de scroll de cada tab é preservada ao voltar (scroll restore
  por rota).

---

## 4. Lista → detalhe (continuidade visual)

Regra central: o item tocado precisa parecer **expandir** para virar a
próxima tela, não teletransportar.

Implementação padrão (Framer Motion):

```tsx
// item da lista
<motion.div layoutId={`project-${id}`} onClick={...}>
  ...
</motion.div>

// tela de detalhe (header/hero)
<motion.div layoutId={`project-${id}`}>
  ...
</motion.div>
```

Quando shared layout não for viável, fallback: `slide-in-right` +
`fade-in` curto (240ms). O item tocado entra em estado `active:bg-muted/60`
no momento do tap e mantém esse estado até a próxima tela montar — isso
ancora visualmente a origem.

Voltar (`back`): animação reversa exata (`slide-out-right` 200ms). A
posição de scroll da lista é restaurada. O item de origem recebe um
flash sutil (`bg-muted/40` 240ms) para reorientação.

Vetos:
- Cross-fade puro lista↔detalhe (perde origem).
- Slide a partir do topo ou da base para detalhe (errado conceitualmente).
- Animação >280ms (parece lento).

---

## 5. Sheets de ação (camada Z=30)

Sheets sobem da base e ancoram em conteúdo abaixo. Usados para:

- Filtros de lista (Obras, Documentos).
- Menu de ações secundárias do item (compartilhar, silenciar).
- Confirmação leve sem decisão destrutiva (destrutiva → Dialog).

Regras:

- Entrada: `slide-up` 220ms `ease-out`, overlay `bg-black/40` `fade-in`
  120ms.
- Saída: `slide-down` 180ms `ease-in`. Overlay sai junto.
- Altura: `max-h-[80vh]`, conteúdo rolável internamente.
- Drag-to-dismiss permitido (gesto vertical), com snap em fechado se
  passar 40% da altura.
- Hairline border no topo (`border-t border-border`), sem shadow.
- Ao fechar, foco retorna ao elemento que abriu.

Importante: a regra **`UI Layout: NEVER use Drawers`** segue valendo
para navegação principal e para conteúdo persistente. Sheets de ação
contextuais (filtro, menu) são exceção controlada — efêmeros, dispensáveis,
sem estado próprio.

---

## 6. Dialogs (camada Z=40)

Modal centrado, foco bloqueado, decisão obrigatória.

- Entrada: overlay `bg-black/60` `fade-in` 140ms; card `scale-in`
  (0.95→1) + `fade-in` 180ms.
- Saída: reverso, 140ms.
- Nunca empilhar Dialog sobre Dialog. Se precisar de 2 decisões, são
  2 dialogs sequenciais (o primeiro fecha antes do segundo abrir, com
  60ms de gap para o olho registrar).
- Dialog **substitui** a barra de ação sticky e a bottom nav (visualmente
  cobertas pelo overlay).

---

## 7. Tela de decisão — substituição da bottom nav

Quando o usuário entra em uma tela cuja única ação é decidir (revisão
de aprovação, assinatura de documento), a bottom nav **deixa visível
mas inerte** ou **é substituída** pela barra de ação sticky (mobile-thumb-ergonomics §6).

Transição:

- Ao entrar: bottom nav faz `fade-out` 160ms; barra de ação faz
  `slide-up` 200ms simultâneo. Coreografia em cross.
- Ao sair (após decidir ou voltar): inverso. Bottom nav volta com
  `fade-in` 160ms.

Isso comunica: "esta tela é especial, sua atenção é decidir".

---

## 8. Toasts e feedback efêmero

- Posição: `bottom`, **acima da bottom nav** (`bottom: calc(60px + env(safe-area-inset-bottom) + 12px)`).
- Entrada: `fade-in` + 4px translate-up, 200ms.
- Duração: sucesso 2.5s; erro 4s com botão "Tentar de novo".
- Saída: `fade-out` 200ms.
- Máximo 1 toast simultâneo; novo substitui antigo (não empilha).
- Nunca usar toast como única forma de erro destrutivo — usar Dialog
  quando exigir confirmação.

---

## 9. Skeletons e troca de estado

- Skeleton → conteúdo real: `fade` 160ms; sem slide, sem scale.
- Conteúdo → skeleton (refetch): só se >300ms; abaixo disso, mantém
  conteúdo visível (silent refetch).
- Empty state após filtro: `fade-in` 160ms do empty, sem layout shift
  acima dele (a área de filtros não pula).

---

## 10. Microfeedback de toque

Ortogonal às transições de camada — mas obrigatório para que cada toque
pareça registrado:

- `active:bg-muted/60 active:scale-[0.99] transition-[transform,background] duration-100`
  em todo card/linha clicável.
- Botões: `active:opacity-90 active:scale-[0.98]`.
- Tap em ícone: ripple discreto via `bg-muted/40` 180ms (Tailwind
  pseudo, não plugin pesado).
- Sem ripple Material Design, sem ondas coloridas, sem glow.

---

## 11. Continuidade entre tabs (estado preservado)

- Cada tab da bottom nav tem **scroll independente** preservado.
- Filtros aplicados em Obras/Documentos persistem ao trocar de aba e
  voltar (sessionStorage por tab).
- Posição em chat/chamado preservada por 5 minutos após sair.
- Detalhe aberto + back na mesma sessão restaura scroll exato da lista.

---

## 12. Veto absoluto

- Page transition spinner.
- Slide horizontal entre tabs da bottom nav.
- Animações >280ms.
- Bounce, elastic, overshoot exagerado (>5%).
- Confetti, fireworks, ondas, partículas.
- Hero entrando com parallax no mobile.
- Loading spinner sozinho na tela (>200ms → skeleton estrutural).
- Sheet ou Dialog sem animação de saída (some "seco").
- Múltiplas camadas modais empilhadas (Dialog sobre Sheet sobre Dialog).
- Transição de rota com fade longo (>200ms) que dá sensação de "carregando".
- Foco perdido após fechar Sheet/Dialog (sempre retorna ao trigger).

---

## 13. Implementação — bibliotecas

Conforme `mem://documentation/animation-system`:

- **Framer Motion** — transições de rota (lista↔detalhe), Sheets,
  Dialogs, `layoutId` para shared element.
- **Tailwind** — `active:`, `hover:` (desktop only via `md:hover:`),
  `transition`, classes `animate-fade-in` / `animate-scale-in` do
  preset.
- **GSAP** — não usar em fluxos do portal cliente mobile. Reservado a
  intros marketing/landing.

`prefers-reduced-motion: reduce` é respeitado globalmente: todas as
transições de slide/scale viram `fade` curto ou instantâneo.

---

## 14. Checklist de PR (coreografia)

- [ ] Cada transição reduz incerteza espacial (não é decorativa)
- [ ] Lista→detalhe usa shared layout ou `slide-in-right` (240ms)
- [ ] Back restaura scroll e dá flash sutil no item de origem
- [ ] Bottom nav troca aba com cross-fade 120ms, sem slide
- [ ] Sheets: `slide-up` 220ms, drag-to-dismiss, hairline border
- [ ] Dialogs: `scale-in` 180ms + overlay `bg-black/60`
- [ ] Toast acima da bottom nav, 1 por vez, sem empilhar
- [ ] Tela de decisão substitui bottom nav por barra de ação (cross)
- [ ] Nenhuma animação >280ms
- [ ] `prefers-reduced-motion` respeitado
- [ ] Foco retorna ao trigger após fechar Sheet/Dialog
- [ ] Microfeedback `active:` em todo elemento clicável
- [ ] Zero spinner sozinho, zero bounce, zero confetti

Falhou 1 → não aprovado.
