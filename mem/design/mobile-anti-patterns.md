---
name: Mobile Anti-Patterns (Veto List)
description: Lista de vetos absolutos para mobile (<768px). Aplicar como checklist negativo em toda tela mobile — se viola, não passa.
type: constraint
---

# Mobile — Anti-Patterns (Veto)

Vetos absolutos em viewport mobile. Se qualquer tela viola, refinar antes de fechar.

1. **Sem tabelas em mobile.** Tabela com colunas em <768px é proibido. Converter para cards ou listas verticais.
2. **Nenhum texto <13px.** Inclui meta, timestamp, badge, chip, label. Mínimo absoluto 13px em fluxo. 12px só em eyebrow UPPER tracking; nunca em conteúdo lido.
3. **Touch targets <44px proibidos.** Inclui ícones de ação, links em lista, chips clicáveis, abas. Hit-area expandida (`before:absolute inset-0`) quando o visual for menor.
4. **Margens laterais <16px proibidas.** Padding lateral mínimo da página: `px-4` (16px); padrão `px-5` (20px). Card interno nunca encosta na borda.
5. **Scroll horizontal implícito proibido.** Se houver scroll-X, exige snap (`snap-x snap-mandatory`) + indicador visível (gradiente borda, dots ou contador). Sem isso → wrap.
6. **Sombras com opacidade >15% proibidas.** Profundidade vem de contraste de gray (Black Haze), não de sombra pesada. Máx `shadow-sm` com alpha ≤0.15.
7. **Máximo 2 CTAs visíveis simultaneamente.** Primário + secundário. Terceira ação vira menu/overflow. Laranja KL aparece em no máximo um botão por tela.
8. **Texto sobre gradiente exige contraste ≥4.5:1.** Se não passa WCAG AA, adicionar overlay sólido ou remover o gradiente. Sem texto crítico sobre fundo dinâmico sem teste de contraste.

## Como aplicar
Antes de fechar qualquer refino mobile, varrer os 8 itens. Violação = bloqueio.
