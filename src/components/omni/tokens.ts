/**
 * Paleta do O.M.N.I. — cores SÓLIDAS, medidas, sem opacidade.
 *
 * ─── POR QUE ABANDONAMOS OPACIDADE ─────────────────────────────────────────
 * A primeira versão usava `text-white/NN` e media o contraste contra o fundo da
 * página (#050505). Errado: o texto não vive no fundo, vive SOBRE O PAINEL, que
 * é mais claro — então o contraste real era menor que o calculado. E o painel em
 * `white/3%` ficava praticamente da cor do fundo, sem forma. Resultado: coisas
 * ilegíveis e painéis que sumiam.
 *
 * Aqui cada cor é um hex fixo com o número que ela entrega SOBRE O PAINEL.
 * A tipografia do O.M.N.I. é minúscula (9,5–13px), então a meta é AAA (7:1),
 * não o mínimo AA — em texto desse tamanho, 4.5:1 ainda cansa a vista.
 *
 * ─── MEDIDO ────────────────────────────────────────────────────────────────
 *   Sobre o painel (#101114):
 *     #E8EAED  15.66:1  AAA   conteúdo, números, nomes
 *     #C3C7CC  11.11:1  AAA   rótulos, descrições
 *     #A1A6AD   7.71:1  AAA   piso absoluto (timestamps, dicas)
 *     #FF7F63   7.61:1  AAA   laranja da marca EM TEXTO
 *     #34D399   9.82:1  AAA   vivo/ok
 *     #FBBF24  11.31:1  AAA   atenção
 *
 *   O laranja cheio (#e8472a) dá só 4.82:1 sobre o painel: serve de PREENCHIMENTO
 *   (barra, ponto, fundo de switch), nunca de texto pequeno. Para texto existe a
 *   variante clara acima.
 *
 * REGRA: nada abaixo de #A1A6AD carrega texto. Ponto.
 */

export const omni = {
  // ── Superfícies ──────────────────────────────────────────────────────────
  /** Fundo da sala. */
  bg: 'bg-[#050505]',
  /** Painel. Distinto do fundo — a borda é que desenha a forma. */
  panel: 'bg-[#101114]',
  /** Campo de entrada / área rebaixada. */
  inset: 'bg-[#0A0B0D]',
  /** Hover de linha. */
  hover: 'hover:bg-[#16181C]',

  // ── Bordas ───────────────────────────────────────────────────────────────
  /** Contorno do painel: 1.59:1 contra o fundo — visível, sem gritar. */
  border: 'border-[#2E323A]',
  /** Divisor entre linhas de uma lista. */
  divider: 'border-[#26292F]',
  /** Borda funcional (input, switch): 4:1 — WCAG exige 3:1 em componente de UI. */
  borderInteractive: 'border-[#6E747C]',

  // ── Texto ────────────────────────────────────────────────────────────────
  /** Conteúdo: números, nomes, o que você lê de verdade. 15.66:1 */
  text: 'text-[#E8EAED]',
  /** Rótulos e descrições. 11.11:1 */
  textMuted: 'text-[#C3C7CC]',
  /** Piso: timestamps, dicas. 7.71:1 — NUNCA desça daqui. */
  textFaint: 'text-[#A1A6AD]',

  // ── Marca e estados ──────────────────────────────────────────────────────
  /** Laranja em TEXTO. 7.61:1 */
  brand: 'text-[#FF7F63]',
  /** Laranja em PREENCHIMENTO (barra, ponto, switch ligado). Não use em texto. */
  brandFill: 'bg-[#e8472a]',
  /** Borda de destaque da marca. */
  brandBorder: 'border-[#e8472a]',

  ok: 'text-[#34D399]',
  okFill: 'bg-[#34D399]',
  warn: 'text-[#FBBF24]',
} as const;
