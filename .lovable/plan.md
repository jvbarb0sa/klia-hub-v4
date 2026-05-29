## Problema

Na tela de login dois elementos têm contraste fraco demais:

1. **Switch Cliente/Equipe** — o lado inativo ("Equipe" na imagem) usa `text-muted-foreground` sobre `bg-muted/50`. O ícone e o texto somem no fundo cinza claro, dando sensação de "desabilitado" em vez de "clicável".
2. **Inputs de e-mail e senha** — no estado vazio usam `bg-muted/25 border-border/50`. A borda é tão clara que o campo se funde com o fundo branco do card. Não dá para perceber a forma do input.

Ambos são problemas reais de UX/UI (affordance + contraste WCAG).

## Mudanças propostas

### 1. Switch Cliente/Equipe — estado inativo
- Texto inativo: `text-muted-foreground` → `text-foreground/70` (cinza escuro, legível).
- Hover do inativo: `hover:text-foreground/80` → `hover:text-foreground`.
- Ícone inativo: herda a cor do texto (já herda hoje via `currentColor`), então fica resolvido automaticamente.
- Track do switch: manter `bg-muted/50` (não precisa mudar — o problema era só o texto).

Resultado: "Equipe" passa a parecer um botão clicável, não um item desabilitado, sem competir com o estado ativo laranja.

### 2. Inputs de e-mail e senha — estado vazio
- Estado vazio: `bg-muted/25 border-border/50` → `bg-background border-border`.
- Estado preenchido: manter `bg-background border-border shadow-sm` (já bom).
- Focus: manter o ring atual (`ring-2 ring-primary/15 border-primary/50 + shadow custom`).
- Placeholder: manter `text-muted-foreground/35` (sutil, ok).

Resultado: o input fica com borda visível desde o primeiro momento, sem precisar de fundo cinza para "criar caixa". Mais limpo e mais legível.

## Não mexer

- CTA principal, footer, heading, subheading, hint, animações GSAP, layout mobile, espaçamentos, tipografia — tudo permanece como está.
- Não alterar o estado ativo do switch (laranja).
- Não engrossar bordas nem adicionar sombra pesada nos inputs.

## Arquivos

- `src/pages/Login.tsx` — ajuste das classes dos 2 botões do switch (linhas ~344 e ~357) e dos 2 Inputs (linhas ~383-388 e ~408-413).