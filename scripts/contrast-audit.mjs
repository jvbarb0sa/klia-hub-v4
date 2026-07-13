#!/usr/bin/env node
/**
 * Auditoria de contraste do design system — WCAG 2.1.
 *
 * Lê os tokens HSL de src/index.css (`:root` = light, `.dark` = dark) e calcula
 * a razão de contraste de todos os pares texto/fundo e UI/fundo que o app
 * realmente usa. Depois varre src/ atrás de classes que DILUEM tokens de texto
 * com opacidade (ex.: text-muted-foreground/60), que é onde o contraste morre
 * silenciosamente mesmo com tokens calibrados.
 *
 * Uso:
 *   node scripts/contrast-audit.mjs            # relatório completo
 *   node scripts/contrast-audit.mjs --fails    # só reprovações
 *   node scripts/contrast-audit.mjs --strict   # exit 1 se houver texto reprovado (CI)
 *
 * Critérios: texto normal AA = 4.5:1 · texto grande/UI = 3:1.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CSS_PATH = join(ROOT, 'src/index.css');
const SRC_PATH = join(ROOT, 'src');

const FLAGS = new Set(process.argv.slice(2));
const ONLY_FAILS = FLAGS.has('--fails');
const STRICT = FLAGS.has('--strict');

// ── Cor: HSL → RGB → luminância → contraste ─────────────────────────────────

function hslToRgb(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

function luminance([r, g, b]) {
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(rgb1, rgb2) {
  const l1 = luminance(rgb1);
  const l2 = luminance(rgb2);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** Composição alfa: fg com alpha sobre bg opaco. */
function blend(fg, alpha, bg) {
  return fg.map((c, i) => c * alpha + bg[i] * (1 - alpha));
}

// ── Parse dos tokens ─────────────────────────────────────────────────────────

function extractBlock(css, selector) {
  const start = css.indexOf(selector);
  if (start === -1) return '';
  let i = css.indexOf('{', start);
  let depth = 1;
  const from = i + 1;
  while (depth > 0 && ++i < css.length) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}') depth--;
  }
  return css.slice(from, i);
}

function parseTokens(block) {
  const tokens = {};
  const re = /--([\w-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*;/g;
  let m;
  while ((m = re.exec(block))) {
    tokens[m[1]] = hslToRgb(Number(m[2]), Number(m[3]), Number(m[4]));
  }
  return tokens;
}

const css = readFileSync(CSS_PATH, 'utf8');
const themes = {
  light: parseTokens(extractBlock(css, ':root')),
  dark: parseTokens(extractBlock(css, '.dark')),
};

// ── Pares auditados ──────────────────────────────────────────────────────────
// role: 'text' → AA 4.5 (obrigatório) · 'ui' → 3.0 (texto grande, ícones, bordas)

const PAIRS = [
  // Texto sobre superfícies
  ['foreground', 'background', 'text', 'texto padrão no shell'],
  ['foreground', 'card', 'text', 'texto padrão em cards'],
  ['foreground', 'muted', 'text', 'texto em áreas muted'],
  ['foreground', 'accent', 'text', 'texto em hover/accent'],
  ['card-foreground', 'card', 'text', 'texto de card'],
  ['popover-foreground', 'popover', 'text', 'texto de popover'],
  ['secondary-foreground', 'secondary', 'text', 'texto em secondary'],
  ['accent-foreground', 'accent', 'text', 'texto em accent'],
  ['muted-foreground', 'background', 'text', 'texto secundário no shell'],
  ['muted-foreground', 'card', 'text', 'texto secundário em cards (par mais usado)'],
  ['muted-foreground', 'muted', 'text', 'texto secundário em áreas muted'],
  ['text-secondary', 'card', 'text', 'hierarquia: secundário'],
  ['text-tertiary', 'card', 'text', 'hierarquia: terciário'],
  ['text-disabled', 'card', 'ui', 'desabilitado (isento na WCAG; alvo 3:1)'],

  // Marca / interativos
  ['primary', 'card', 'text', 'links e texto brand em cards'],
  ['primary', 'background', 'text', 'links e texto brand no shell'],
  ['primary-foreground', 'primary', 'text', 'rótulo de botão primário'],
  ['primary-muted-foreground', 'primary-muted', 'text', 'chips/soft brand'],
  ['destructive-foreground', 'destructive', 'text', 'rótulo de botão destrutivo'],
  ['destructive', 'card', 'text', 'texto de erro em cards'],

  // Status (usados como texto de badge/label sobre card)
  ['status-success', 'card', 'text', 'texto de sucesso'],
  ['status-warning', 'card', 'text', 'texto de alerta'],
  ['status-error', 'card', 'text', 'texto de erro'],
  ['status-info', 'card', 'text', 'texto informativo'],
  ['status-active', 'card', 'text', 'status ativo'],
  ['status-cooling', 'card', 'text', 'status esfriando'],
  ['status-risk', 'card', 'text', 'status em risco'],
  ['status-lost', 'card', 'text', 'status perdido'],

  // Pares soft/muted (só existem no dark; no light são pulados)
  ['success-foreground', 'success-muted', 'text', 'badge soft de sucesso'],
  ['warning-foreground', 'warning-muted', 'text', 'badge soft de alerta'],

  // Sidebar (sempre near-black nos dois temas)
  ['sidebar-foreground', 'sidebar-background', 'text', 'itens da sidebar'],
  ['sidebar-foreground', 'sidebar-hover', 'text', 'item da sidebar em hover'],
  ['sidebar-primary', 'sidebar-background', 'text', 'destaque brand na sidebar'],
  ['sidebar-accent-foreground', 'sidebar-accent', 'text', 'item ativo da sidebar'],
  ['sidebar-primary-foreground', 'sidebar-primary', 'text', 'rótulo sobre brand na sidebar'],

  // Código / tabelas
  ['code-foreground', 'code-background', 'text', 'blocos de código'],
  ['foreground', 'table-header', 'text', 'cabeçalho de tabela'],
  ['muted-foreground', 'table-header', 'text', 'texto secundário em th'],

  // UI não-textual (3:1 contra superfície adjacente)
  ['border', 'card', 'ui', 'borda padrão vs card'],
  ['border', 'background', 'ui', 'borda padrão vs shell'],
  ['input', 'card', 'ui', 'borda de input'],
  ['ring', 'background', 'ui', 'anel de foco'],
  ['primary', 'card', 'ui', 'botão primário como bloco'],
  ['chart-axis', 'card', 'ui', 'eixos de gráfico'],
  ['chart-1', 'card', 'ui', 'série 1'],
  ['chart-2', 'card', 'ui', 'série 2'],
  ['chart-3', 'card', 'ui', 'série 3'],
  ['chart-4', 'card', 'ui', 'série 4'],
  ['chart-5', 'card', 'ui', 'série 5'],
];

const THRESHOLD = { text: 4.5, ui: 3 };

// ── Varredura de diluições no código ────────────────────────────────────────

const TEXT_TOKEN_TO_VAR = {
  foreground: 'foreground',
  'muted-foreground': 'muted-foreground',
  'card-foreground': 'card-foreground',
  primary: 'primary',
  'primary-foreground': 'primary-foreground',
  'secondary-foreground': 'secondary-foreground',
  'accent-foreground': 'accent-foreground',
  destructive: 'destructive',
  'sidebar-foreground': 'sidebar-foreground',
  'status-success': 'status-success',
  'status-warning': 'status-warning',
  'status-error': 'status-error',
  'status-info': 'status-info',
  'status-active': 'status-active',
  'status-cooling': 'status-cooling',
  'status-risk': 'status-risk',
  'status-lost': 'status-lost',
  white: null, // literal
  black: null, // literal
};

const DILUTION_RE = new RegExp(
  String.raw`\b(?:text|placeholder)-(${Object.keys(TEXT_TOKEN_TO_VAR).join('|')})\/(\d{1,3})\b`,
  'g',
);

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (name === 'node_modules' || name.startsWith('.')) continue;
      yield* walk(full);
    } else if (/\.(tsx|ts)$/.test(name) && !/\.(test|spec)\./.test(name)) {
      yield full;
    }
  }
}

function scanDilutions() {
  const hits = new Map(); // "classe" → { count, files: Map(file → linhas[]) }
  for (const file of walk(SRC_PATH)) {
    const content = readFileSync(file, 'utf8');
    const lines = content.split('\n');
    lines.forEach((line, i) => {
      let m;
      DILUTION_RE.lastIndex = 0;
      while ((m = DILUTION_RE.exec(line))) {
        const cls = m[0];
        if (Number(m[2]) >= 100) continue;
        if (!hits.has(cls)) hits.set(cls, { token: m[1], alpha: Number(m[2]) / 100, count: 0, files: new Map() });
        const h = hits.get(cls);
        h.count++;
        const rel = relative(ROOT, file);
        if (!h.files.has(rel)) h.files.set(rel, []);
        h.files.get(rel).push(i + 1);
      }
    });
  }
  return [...hits.values()].sort((a, b) => b.count - a.count);
}

// ── Relatório ────────────────────────────────────────────────────────────────

const fmt = (r) => r.toFixed(2).padStart(5);
let textFails = 0;

console.log('═'.repeat(74));
console.log(' AUDITORIA DE CONTRASTE — tokens de src/index.css (WCAG 2.1 AA)');
console.log('═'.repeat(74));

for (const [themeName, tokens] of Object.entries(themes)) {
  console.log(`\n■ TEMA ${themeName.toUpperCase()}`);
  console.log('─'.repeat(74));
  let pass = 0;
  let skip = 0;
  for (const [fg, bg, role, note] of PAIRS) {
    if (!tokens[fg] || !tokens[bg]) {
      skip++;
      continue;
    }
    const ratio = contrast(tokens[fg], tokens[bg]);
    const need = THRESHOLD[role];
    const ok = ratio >= need;
    if (ok) pass++;
    else if (role === 'text') textFails++;
    if (ok && ONLY_FAILS) continue;
    const badge = ok ? ' ok ' : role === 'text' ? 'FAIL' : 'ver.';
    console.log(
      `  [${badge}] ${fmt(ratio)}:1 (min ${need})  ${fg} / ${bg}` + ` — ${note}`,
    );
  }
  console.log(`  → ${pass} de ${PAIRS.length - skip} pares aprovados (${skip} não se aplicam a este tema)`);
}

// Diluições
const dilutions = scanDilutions();
console.log(`\n■ DILUIÇÕES DE TEXTO NO CÓDIGO (classes com /NN)`);
console.log('─'.repeat(74));
if (dilutions.length === 0) {
  console.log('  nenhuma encontrada');
} else {
  for (const d of dilutions) {
    let effective = '';
    const varName = TEXT_TOKEN_TO_VAR[d.token];
    const over = 'card';
    const ratios = [];
    for (const [themeName, tokens] of Object.entries(themes)) {
      const fg = varName ? tokens[varName] : d.token === 'white' ? [1, 1, 1] : [0, 0, 0];
      const bg = tokens[over];
      if (!fg || !bg) continue;
      const r = contrast(blend(fg, d.alpha, bg), bg);
      ratios.push(`${themeName} ${r.toFixed(2)}:1${r < 4.5 ? ' ✗' : ''}`);
    }
    if (ratios.length) effective = `  → efetivo sobre card: ${ratios.join(' · ')}`;
    console.log(`  ${d.count.toString().padStart(3)}× ${[...d.files.keys()].length} arquivo(s)  ${'text-' + d.token + '/' + Math.round(d.alpha * 100)}${effective}`);
    if (!ONLY_FAILS) {
      for (const [file, lns] of [...d.files.entries()].slice(0, 3)) {
        console.log(`        ${file}:${lns.slice(0, 6).join(',')}`);
      }
    }
  }
  console.log(
    '\n  Nota: razões efetivas calculadas sobre `card`; sobre superfícies mais',
  );
  console.log('  escuras (dark) ou mais claras (light) o resultado é ainda pior.');
}

console.log('\n' + '═'.repeat(74));
console.log(
  ` Resultado: ${textFails === 0 ? 'nenhuma' : textFails} reprovação(ões) de TEXTO nos tokens.` +
    ` Diluições no código: ${dilutions.reduce((a, d) => a + d.count, 0)} ocorrência(s).`,
);
console.log('═'.repeat(74));

if (STRICT && textFails > 0) process.exit(1);
