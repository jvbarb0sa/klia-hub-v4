/**
 * Escala de contraste do O.M.N.I.
 *
 * O centro de comando vive fora do tema (é sempre preto, como a sidebar), então
 * não usa os tokens do design system. Sem uma régua própria, vira o que virou:
 * labels em `white/25` — 2.08:1 sobre #050505, ilegível.
 *
 * Números medidos contra o fundo #050505 (o `bg` abaixo):
 *   white/25 → 2.08:1  ❌     white/50 → 5.30:1  ✅ mínimo para texto
 *   white/30 → 2.53:1  ❌     white/60 → 7.33:1  ✅
 *   white/35 → 3.07:1  ⚠️      white/90 → 16.33:1 ✅
 *   #e8472a cheio → 5.21:1 ✅ · diluído a 80% cai para 3.62:1 ❌
 *
 * REGRA: nada abaixo de /50 carrega texto. Opacidades menores só em borda,
 * divisor e fundo — coisas que ninguém precisa ler.
 */

export const omni = {
  /** Fundo da sala. */
  bg: 'bg-[#050505]',

  /** Texto que precisa ser lido sem esforço: números, nomes, conteúdo. */
  text: 'text-white/95',
  /** Rótulos, descrições, metadados. 7.33:1 — passa AA com folga. */
  textMuted: 'text-white/60',
  /** Piso absoluto: timestamps, dicas. 5.30:1. Nunca desça daqui. */
  textFaint: 'text-white/50',

  /** Laranja da marca. SEMPRE cheio — diluído reprova contraste. */
  brand: 'text-[#e8472a]',
  brandBg: 'bg-[#e8472a]',

  /** Superfície de painel. */
  panel: 'bg-white/[0.03] border border-white/[0.09]',
  /** Divisores e bordas — não carregam texto, podem ser sutis. */
  divider: 'border-white/[0.07]',

  /** Vivo, saudável. */
  ok: 'text-emerald-400',
} as const;
