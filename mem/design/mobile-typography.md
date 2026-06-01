---
name: Mobile Typography & Optical Correction
description: Contrato tipográfico para mobile do KL Control. Define tamanhos, pesos, line-height, uso de muted-foreground, correção óptica em dark mode, tabular-nums e vetos. Vale para todo /client/* em mobile (<768px). Complementa Mobile Hierarchy e Mobile Card Density.
type: design
---

# Tipografia mobile — contrato

Mobile não é desktop encolhido. Tamanhos vêm para baixo, peso vem para baixo no dark, hierarquia se mantém por contraste de peso e cor — não por tamanho.

## Escala canônica (mobile <768px)

| Uso | Tamanho | Peso | Line-height | Cor |
|---|---|---|---|---|
| Saudação Resumo (hero único) | 22px | 600 | 1.15 | foreground |
| Título de tela (Obras, Aprovações, Chamados, Docs, Atualizações, Conta) | 17px | 600 | 1.2 | foreground |
| Nome da obra (detalhe) | 17–18px | 600 | 1.2 | foreground |
| Título de seção dentro da tela | 14px | 600 | 1.25 | foreground |
| Título de item de lista | 14–15px | 600 | 1.3 | foreground |
| Body / descrição | 13–14px | 400–500 | 1.45 | foreground |
| Subtítulo / contexto secundário | 12px | 500 | 1.4 | muted-foreground |
| Meta (data, "há 3h", contadores) | 11px | 500 | 1.3 | muted-foreground |
| Status chip | 10–11px | 600 | 1 | semantic token |
| Microlabel (uppercase) | 10px | 600 | 1 | muted-foreground · `tracking-[0.06em]` |
| Número-destaque (progresso, contagem) | 14–18px | 600 | 1 · `tabular-nums` | foreground ou status |

**Veto:** título mobile ≥ 24px fora da saudação. **Veto:** body < 13px em conteúdo de leitura. **Veto:** peso 700+ em superfície dark (vira borrão por halation).

## Correção óptica — dark mode

No dark mode, texto claro sobre fundo escuro **engorda visualmente** (halation). Compensar:

- Reduzir peso em um degrau quando comparado ao light. Onde light usaria `font-semibold` (600), considerar `font-medium` (500) para body em dark se ficar gordo.
- Headings mantêm 600; **nunca 700+** em mobile dark.
- `letter-spacing` levemente negativo em títulos: `tracking-[-0.01em]` (17–18px), `tracking-[-0.015em]` (22px).
- `font-feature-settings: "ss01", "cv11"` quando a fonte suportar (Inter/Geist) — alinhamento óptico mais limpo. Aplicar global, não por elemento.
- Body: `text-foreground` com `font-normal` quando o texto for longo (>2 linhas); `font-medium` para 1 linha.
- Evitar branco puro em texto. Usar token `foreground` (já é HSL próximo, não 100%).

## Uso de `text-muted-foreground`

**Usar para:**
- Metadados (data, "há X tempo", contadores, IDs)
- Labels de campo, microlabels
- Subtítulos descritivos
- Texto auxiliar dentro de cards (segunda linha)
- Placeholders e estados vazios curtos

**Não usar para:**
- Informação que entra na decisão (nome, valor, status legível)
- Texto interativo (links, botões ghost) — usar `text-foreground` + underline/hover
- Mensagens de erro ou alerta — usar tokens `text-status-*`

## Números, métricas, prazos

- **Sempre `tabular-nums`** em: progresso %, contagem (`{n}/total`), prazo (`12d`, `há 3h`), data (`12 mar`), valores absolutos.
- Alinhamento: números relacionados (coluna de KPIs, lista de itens com contador) **alinhados à direita** quando possível.
- Unidades em peso menor e `muted-foreground`: `<span class="text-[11px] font-medium text-muted-foreground ml-0.5">d</span>`.
- Percentual e dia: sem espaço antes da unidade (`72%`, `12d`); valor monetário: respeita locale `pt-BR` (já tratado em formatters).
- **Veto:** mistura de fontes proporcional e tabular em mesma coluna de números.

## Uppercase / microlabels

- Uppercase **apenas** em microlabels ≤ 10px com `tracking-[0.06em]` (overline de KPI, eyebrow de seção quando absolutamente necessário).
- **Veto:** uppercase em botão, em título de seção 12px+, em status chip que já tem peso 600. Uppercase grande parece grito.
- Eyebrow de seção: prefira **sem uppercase** — 11–12px `muted-foreground` `font-medium` já basta.

## Line-height por contexto

| Contexto | Line-height |
|---|---|
| Título de tela / hero | 1.15–1.2 |
| Título de card | 1.25–1.3 |
| Body 13–14px | 1.45 |
| Meta / chip | 1–1.3 |
| Texto longo (descrição em modal, body de update) | 1.5 |

**Regra:** quanto maior o tamanho, menor o line-height (relativo). Títulos respiram menos. Body longo respira mais.

## Truncamento e quebra

- Títulos de item: `truncate` (1 linha) — nunca quebra.
- Subtítulos/contexto: `line-clamp-1` em listas densas, `line-clamp-2` em cards de seção.
- Body de descrição: `line-clamp-2` em listas, livre em detalhe.
- **Nunca** deixar texto orfão (uma palavra na próxima linha) em título de hero — usar `text-balance` quando suportado.

## Inputs e formulários (reforço)

- `h-11` (44px) + `text-base` (16px) — evita zoom iOS. Já em [Mobile Rules](mem://design/mobile-rules).
- Label: 12px `font-medium` foreground; helper: 11px muted-foreground.
- Erro: 11px `text-status-risk` `font-medium`.

## Checklist de revisão tipográfica (PR mobile)

- [ ] Nenhum título mobile ≥ 24px fora da saudação do Resumo
- [ ] Nenhum peso 700+ em mobile dark
- [ ] Body em texto de leitura ≥ 13px
- [ ] Tabular-nums aplicado em todo número
- [ ] Uppercase só em microlabel ≤ 10px com tracking
- [ ] Metadados em `text-muted-foreground`, decisão em `text-foreground`
- [ ] Line-height seguindo a matriz por contexto
- [ ] `tracking-[-0.01em]` aplicado em títulos 17px+
- [ ] Sem branco puro (#FFF) em texto — usar token
- [ ] Truncamento aplicado em listas densas