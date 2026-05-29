## Problema

No switch Cliente/Equipe, o lado inativo some. O track usa `bg-muted/50` (cinza muito diluído) sobre o card branco, então só aparece a pílula laranja "flutuando" — não dá pra ler como um toggle de duas posições. A metade inativa precisa existir visualmente.

## Mudança

Arquivo: `src/pages/Login.tsx` (~linha 336).

**Track do switch:**
- `bg-muted/50` → `bg-[hsl(210_14%_90%)]` (mesmo cinza-família dos inputs, só um pouco mais claro). Vira uma cápsula cinza sólida, visível à primeira leitura, com a pílula laranja deslizando dentro dela.
- Adicionar `border border-[hsl(214_11%_82%)]` (borda fina cinza médio) pra dar contorno físico e separar do card branco — mesma lógica das bordas dos inputs.

**Texto inativo:**
- Manter `text-foreground` (já está legível; o ganho de contraste vem do track sólido por trás).

## Não mexer

- Pílula ativa laranja, animação de slide, ícones, padding, raio, tipografia.
- Inputs, CTA, heading, footer, layout — nada disso muda.
- Nenhuma sombra colorida, nenhum glow.

## Resultado

A metade "Equipe" passa a ter uma célula cinza real ao redor, igual à metade "Cliente" tem a pílula laranja. Lê como toggle de duas posições, não como botão solto com texto ao lado.