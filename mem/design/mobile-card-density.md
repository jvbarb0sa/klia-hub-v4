---
name: Mobile Card Density (contract per card type)
description: Contrato de densidade e anatomia dos cards mobile. Define padding, altura, slots obrigatórios e vetos por tipo (obra, aprovação, chamado, documento, perfil/seção, empty). Vale para todo /client/* em mobile (<768px). Complementa Mobile Information Hierarchy e Anti-AI UI Rules.
type: design
---

# Cards mobile — contrato de densidade

Cada card precisa justificar o espaço que ocupa. **Card sem 3+ informações úteis vira linha de lista.**

## Anatomia base (todo card mobile)

- Padding: `px-4 py-3` (cards de lista) · `px-4 py-4` (cards de seção)
- Radius: 6px (DS travado, nunca mudar)
- Border: `border border-border` (hairline) · sem sombra · sem gradiente · sem glass
- Fundo: `bg-card`; pressed: `active:bg-accent/40 transition-colors duration-100`
- Sem `border-l` colorido grosso (constraint travado)
- Altura: livre, mas **alvo: 72–96px** para card de lista. Acima disso só com justificativa real.
- Toque: card inteiro clicável quando há destino; hit-area ≥ 44px de altura
- Chevron `>` à direita apenas quando a ação primária é "abrir"; some quando há CTAs inline

## Hierarquia tipográfica padrão

| Slot | Tamanho | Peso | Cor |
|---|---|---|---|
| Título do item | 14–15px | 600 | foreground |
| Subtítulo / contexto | 12px | 500 | muted-foreground |
| Meta (data, prazo, contador) | 11px | 500 | muted-foreground |
| Status chip | 10–11px | 600 | semantic token |
| Valor numérico relevante | 14px tabular-nums | 600 | foreground (ou status) |

**Veto:** mais de 1 tamanho/peso "destacado" no mesmo card. Hierarquia se cria por contraste de peso, não por inflar tamanhos.

## Por tipo de card

### Card de obra (`ProjectMobileCard`)
Slots, em ordem:
1. **Nome da obra** (truncado 1 linha) · **status chip** à direita
2. Linha de meta: `Etapa atual · {nome}` ou ícone
3. **Barra de progresso** (h-1.5, full-width, cor por saúde)
4. Linha inferior: `{n}/{total} etapas · prazo: {restante}` · ícone de saúde se ≠ ok
5. CTA: card inteiro abre detalhe (chevron à direita)

**Cortar:** thumbnail grande, sparkline, ícone decorativo de obra, KPI grid interno, descrição da obra, lista de responsáveis (mover para detalhe).

### Card de aprovação
Slots:
1. **Título da pendência** (1 linha) · **status chip** (Pendente/Aprovada/Reprovada)
2. Meta: `{obra} · solicitado por {nome} · há {tempo}`
3. Descrição (máx 2 linhas, truncada) — opcional
4. Foto/thumb 56×56 à esquerda se houver (1 thumb, não galeria)
5. **Ações inline** quando status=Pendente: `Aprovar | Reprovar` (botões iguais, sem laranja; laranja só se for ação crítica única)

**Cortar:** card aninhado da obra, contador de fotos, linha "criado em" se "há {tempo}" já está visível, badges decorativos.

### Card de chamado
Slots:
1. **Título** (1 linha) · **status chip** (Aberto/Em andamento/Resolvido)
2. Meta: `{obra} · {canal/responsável} · atualizado há {tempo}`
3. Badge `Resposta nova` quando aplicável (à direita, próximo do chevron)
4. CTA: card inteiro abre o thread

**Cortar:** preview da última mensagem (vai dentro do thread), avatar do responsável (texto já basta), categoria/tags decorativas.

### Card de documento
Slots (linha densa, não card volumétrico):
1. **Ícone de tipo** 16px · **nome do arquivo** (truncado)
2. Meta inferior: `{obra} · {tipo} · {data}`
3. Badge `Novo` quando recente
4. Ação: tap = abrir; "..." 44px = menu (baixar, compartilhar)

**Cortar:** thumbnail grande, preview de imagem inflado, tamanho do arquivo (raramente útil), card por pasta.

### Card de perfil / seção de configurações
Padrão **iOS Settings row**, não card:
1. Rótulo à esquerda · valor atual ou ação à direita · chevron
2. Agrupar em listas com separator hairline interno; **1 border externo por grupo**, não por linha

**Cortar:** card individual por configuração, ícone colorido por seção, descrição "explicativa" embaixo da label.

### Empty state (mobile)
Estrutura única:
1. Ícone 20px (lucide, foreground/muted)
2. Título 14px, 1 linha
3. Subtítulo 12px, 0–1 linha
4. CTA ghost inline (quando há próxima ação)

**Veto:** ilustração SVG, ícone ≥ 32px, parágrafo de 2+ linhas, card grande wrapper do empty.

## Regras gerais de densidade

- **1 card = 1 unidade.** Sem card-dentro-de-card. Se precisa subdividir, use separator hairline interno.
- **Máx 1 CTA primário por card.** Demais ações em chevron, "..." ou inline secundário.
- **Status chip único por card.** Não empilhar 2 badges (Status + "Novo" só passa se "Novo" for badge minúsculo à direita).
- **Laranja KL no máximo em 1 elemento do card** (status crítico OU CTA primário, nunca ambos).
- **Tabular-nums** em todo número (progresso, contagem, prazo).
- **Truncate em 1 linha** para títulos; **line-clamp-2** no máximo para descrições.
- **Pressed feedback** via `active:bg-accent/40` (não scale em cards grandes — só em botões/chips).

## Checklist de revisão por card

- [ ] O card tem ≥ 3 informações úteis distintas (caso contrário vira linha)
- [ ] Altura ≤ 96px (ou justifique)
- [ ] Só 1 título/destaque, hierarquia por peso
- [ ] Só 1 status chip
- [ ] Laranja KL em ≤ 1 elemento
- [ ] Sem thumbnail/ícone decorativo grande
- [ ] Sem card aninhado
- [ ] CTA primário único (ou nenhum se a ação é abrir)
- [ ] Pressed state aplicado
- [ ] Tabular-nums em números
- [ ] Sem `border-l` colorido grosso, sem sombra, sem gradiente