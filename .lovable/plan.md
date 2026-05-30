## Diagnóstico da tela atual (`SelectClientGate` + `SelectClientDialog`)

Hoje a tela é uma "card-com-aviso-genérico-de-IA":

- **UX quebrada:** o usuário interno cai numa tela só para clicar em outro botão que abre um **dialog** que mostra a lista. São **2 cliques + modal por cima** para uma decisão única e óbvia.
- **CTA laranja gigante** ocupando metade do card → viola `anti-ai-ui-rules` (CTA com peso decorativo, laranja sem intenção operacional).
- **Ícone azulado dentro de quadrado cinza** no canto → padrão "AI empty state" — sem função, só decoração.
- **Cópia paternalista** ("O Portal do Cliente só carrega dados de UM cliente por vez…") explicando arquitetura interna em vez de só pedir a ação.
- **Sem busca, sem teclado, sem preview** — não é Linear/Vercel/Stripe, é template.
- Card flutuando isolado em fundo cinza vazio → desperdício de viewport, sem densidade.

## Norte do refino (modo editorial, sem redesign)

Aplicar `editorial-refinement-mandate` + `anti-ai-ui-rules` + `client-portal-baseline`:
- Subtração antes de adição.
- Zero laranja decorativo.
- Densidade alta, hierarquia tipográfica curta.
- Lista **inline na própria tela** (não abrir dialog em cima).
- Tratar como um **command-palette/picker**, não um "alert card".

## Plano

### 1. `SelectClientGate.tsx` — vira o próprio picker (substitui o dialog intermediário)

Layout em coluna centrada, largura `max-w-lg`, sem card decorativo flutuando:

```text
┌─────────────────────────────────────────────┐
│  Selecionar cliente                         │  ← H1 text-[15px] font-semibold
│  Escolha o cliente que deseja visualizar.   │  ← text-[12px] muted
│                                             │
│  [🔎  Buscar cliente…                    ]  │  ← SearchInput h-9, autoFocus
│                                             │
│  ─────────────────────────────────────────  │
│  Construtora ABC          João Silva     ›  │  ← linha h-10, hover bg-muted/40
│  Engemax                  Maria Souza    ›  │
│  Vértice Engenharia       Pedro Lima     ›  │
│  …                                          │
│  ─────────────────────────────────────────  │
│                                             │
│  ← Voltar ao Portal Interno     ⌘K · Esc    │  ← footer text-[11px]
└─────────────────────────────────────────────┘
```

Regras:
- **Sem** o quadrado-com-ícone-shield (remover de vez — é estética de IA).
- **Sem** CTA laranja. A própria linha do cliente é o CTA: 1 clique = entra.
- **Sem** título "Selecione um cliente" em peso bold gigante; usar hierarquia plana do portal cliente baseline (text-[15px]).
- Cópia enxuta: "Escolha o cliente que deseja visualizar." (sem explicar arquitetura).
- Para cliente real com múltiplos vínculos: mesma tela, mesmo picker, só o título muda para "Escolha qual conta acessar".
- "Voltar ao Portal Interno" vira link discreto no rodapé (não botão), só aparece para internos.
- Atalhos: `↑/↓` navega, `Enter` confirma, `Esc` volta (interno) / no-op (cliente). Mostrar dica `↵` na linha em hover.

### 2. `SelectClientDialog.tsx` — mantém, mas usado só pelo `PortalSwitcher`

O dialog continua existindo para o fluxo "trocar de cliente já dentro do portal" (acionado pelo `PortalSwitcher` na sidebar). Lá ele faz sentido (overlay sobre contexto). **Nenhuma alteração funcional**, apenas:
- Remover o quadrado-ícone `ShieldAlert` do header (mesma razão anti-AI).
- Encurtar a description default para uma linha.

### 3. Não tocar

- `PortalSwitcher`, `AuthProvider`, roteamento, lógica de `activeClientId`.
- Cliente real com 1 vínculo continua nunca caindo no gate (já resolvido no `PortalSwitcher`).
- Sem alteração em tokens, sem novo componente fora de `controls/` (reusa `SearchInput` da camada já criada na Rodada 1).

## Arquivos afetados

- `src/components/client/SelectClientGate.tsx` — reescrito (picker inline).
- `src/components/SelectClientDialog.tsx` — limpeza visual mínima (remove ícone-quadrado, encurta copy).

## Critério de aceite (rubrica ≥4/5)

- Zero quadrado-ícone-decorativo, zero CTA laranja na tela.
- 1 clique do gate até estar dentro do portal (antes: 2 cliques + modal).
- Busca focada por padrão, teclado funcional (↑↓ Enter Esc).
- Tipografia/densidade idênticas ao baseline do Portal do Cliente (text-[15px]/12px, radius 6px, h-9).
- Passa leitura "não parece IA": sem decoração, sem laranja gratuito, sem cópia explicando arquitetura.
