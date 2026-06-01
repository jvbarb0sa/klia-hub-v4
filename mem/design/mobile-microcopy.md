---
name: Mobile Microcopy Contract
description: Regras editoriais de microcopy mobile do KLIA HUB (/client/* <768px) — títulos, descrições, CTAs, empty states, erros e confirmações operacionais
type: design
---

# Mobile Microcopy Contract — KLIA HUB (/client/* <768px)

Toda string visível em mobile deve ser **curta, útil e operacional**. Texto não é decoração — é interface. Se uma palavra não reduz dúvida ou não orienta ação, ela sai.

Aplica-se a `/client/*` em viewports <768px. Desktop pode tolerar texto mais longo; mobile não.

---

## 1. Princípios

1. **Clareza antes de simpatia.** "Aprovar projeto" > "Vamos lá, é só clicar para aprovar!".
2. **Ação antes de descrição.** Verbo no infinitivo, objeto explícito. "Abrir chamado", não "Chamados".
3. **Concreto antes de genérico.** "Ver obra Edifício Aurora" > "Gerenciar projetos".
4. **Operacional, não marketing.** Sem "potencialize", "desbloqueie", "explore", "transforme".
5. **Sem KL-branding interno em texto operacional.** O usuário sabe onde está; não precisa ler "KLIA HUB" em cada tela.
6. **Português direto, sem anglicismos desnecessários.** "Enviar" > "Submit". "Anexar" > "Upload". "Sair" > "Logout".

---

## 2. Títulos de tela (H1)

- 1 a 3 palavras. Substantivo único e direto.
- Diz o que **é**, não o que faz.
- Sem prefixo "Minhas/Meus" — o portal já é do usuário.

| ✅ Permitido | ❌ Proibido |
|---|---|
| Resumo | Meu painel de controle |
| Obras | Minhas obras em andamento |
| Aprovações | Itens aguardando sua aprovação |
| Chamados | Central de atendimento |
| Documentos | Biblioteca de arquivos |
| Atualizações | Linha do tempo de eventos |
| Mais | Configurações e perfil |

**Veto:** "Timeline" na UI (banido por regra de vocabulário). Use **Atualizações**.

---

## 3. Subtítulos e descrições

- Opcional. Só existe se reduz dúvida real.
- Máx 60 caracteres. 1 linha em mobile.
- Sem ponto final em fragmentos curtos.
- Nunca repete o título com sinônimos.

| ✅ | ❌ |
|---|---|
| 3 pendentes · responda até sexta | Aqui você pode acompanhar tudo que precisa de atenção |
| Última atualização há 2h | Mantenha-se sempre informado sobre sua obra |
| Nenhum item neste mês | Você ainda não tem registros para visualizar no momento |

---

## 4. CTAs (botões e links de ação)

- **Verbo + objeto.** "Ver obra", "Abrir chamado", "Anexar arquivo".
- **Máx 3 palavras.**
- **Específico ao contexto.** Nunca "Continuar" genérico se "Enviar resposta" couber.
- **Sem urgência fabricada.** Sem "AGORA!", "JÁ!", "Última chance".
- **Destrutivo nomeia o que destrói.** "Excluir documento", não "Excluir".

### Vocabulário canônico de ações

| Contexto | CTA correto | CTA banido |
|---|---|---|
| Abrir detalhe de obra | Ver obra | Acessar / Gerenciar / Explorar |
| Criar chamado | Abrir chamado | Novo / Iniciar atendimento |
| Responder chamado | Responder | Enviar mensagem agora |
| Aprovar item | Aprovar | Confirmar aprovação |
| Reprovar item | Reprovar | Negar / Rejeitar item |
| Anexar arquivo | Anexar arquivo | Upload / Selecionar do dispositivo |
| Enviar documento | Enviar documento | Submeter / Compartilhar |
| Baixar arquivo | Baixar | Download / Salvar localmente |
| Ver lista completa | Ver tudo | Visualizar mais opções |
| Voltar uma tela | Voltar | Retornar à tela anterior |
| Confirmar ação salva | OK | Entendi, obrigado |
| Sair da conta | Sair | Encerrar sessão / Logout |

**Banidos sempre:** "Gerenciar", "Explorar", "Acompanhar melhor", "Saiba mais", "Conheça", "Descubra", "Continue", "Próximo passo", "Vamos lá".

---

## 5. Empty states

Estrutura fixa, 3 linhas no máximo:

1. **O que não há** — 1 frase neutra, sem desculpas. ("Nenhum chamado aberto.")
2. **Quando vai aparecer** — condição concreta.
3. **CTA opcional** — só se faz sentido no contexto.

### Exemplos canônicos

| Tela | Linha 1 | Linha 2 | CTA |
|---|---|---|---|
| Aprovações | Nenhuma aprovação pendente | Itens aparecem aqui quando a KL solicitar sua decisão | — |
| Chamados | Nenhum chamado em aberto | Abra um chamado para falar com a equipe da obra | Abrir chamado |
| Documentos | Nenhum documento disponível | Contratos, plantas e relatórios serão publicados aqui pela KL | — |
| Atualizações | Nenhuma atualização recente | Eventos da obra aparecem aqui em tempo real | — |
| Obras | Nenhuma obra vinculada | Quando a KL vincular você a uma obra, ela aparecerá aqui | — |

**Vetos:** ilustrações com texto motivacional ("Que tal começar?"), emojis decorativos, "Ops!", piadas.

---

## 6. Mensagens de erro

Estrutura: **O que aconteceu → Como resolver**. Sem código técnico visível.

- Máx 2 frases curtas.
- Tom neutro, nunca culpa o usuário.
- Sem "Erro 500", stack trace, UUID.
- Sempre oferece próxima ação quando possível.

### Catálogo

| Situação | Mensagem |
|---|---|
| Falha de rede | Sem conexão. Verifique sua internet e tente novamente. |
| Timeout | A resposta demorou demais. Toque para tentar novamente. |
| Upload falhou | Não foi possível enviar o arquivo. Tente novamente. |
| Arquivo grande demais | Arquivo maior que 25 MB. Reduza o tamanho e envie de novo. |
| Formato inválido | Formato não aceito. Envie PDF, JPG ou PNG. |
| Sessão expirada | Sua sessão expirou. Entre novamente para continuar. |
| Permissão negada | Você não tem acesso a este item. |
| Conflito (409) | Este item foi atualizado por outra pessoa. Recarregue para ver a versão atual. |
| Erro genérico (5xx) | Não foi possível concluir agora. Tente novamente em instantes. |

**Banidos:** "Ops!", "Algo deu errado :(", "Erro desconhecido", "Tente mais tarde" sem ação.

---

## 7. Confirmações (toasts, chips, dialogs de sucesso)

- **Diz o que foi salvo, no passado, em 1 frase.**
- Sem exclamação. Sem emoji. Sem "Sucesso!".
- Some sozinho em 2–3s (toast) ou 1.5s (chip inline).

### Catálogo

| Ação | Confirmação |
|---|---|
| Aprovação registrada | Decisão registrada |
| Reprovação com motivo | Reprovação enviada |
| Chamado criado | Chamado aberto |
| Mensagem enviada em chamado | Enviado |
| Documento enviado | Documento enviado |
| Documento baixado | Download concluído |
| Preferência alterada | Preferência salva |
| Senha alterada | Senha atualizada |
| Saída | (redireciona, sem toast) |

**Veto:** "Tudo certo!", "Pronto!", "Salvo com sucesso!", "Operação realizada com êxito".

---

## 8. Dialogs de confirmação (ações destrutivas / críticas)

- **Título** = verbo + objeto destruído. "Excluir documento?"
- **Corpo** = consequência concreta, 1 frase.
- **CTA primário** = repete o verbo destrutivo (variant `destructive`).
- **CTA secundário** = "Cancelar".

| Ação | Título | Corpo | Primário |
|---|---|---|---|
| Sair da conta | Sair da conta? | Você precisará entrar novamente para acessar o portal. | Sair |
| Cancelar upload | Cancelar envio? | O arquivo não será enviado. | Cancelar envio |
| Reprovar item | Reprovar item? | Informe o motivo abaixo. A KL será notificada. | Reprovar |

---

## 9. Labels de status (chips e badges)

- 1 palavra sempre que possível. Máx 2.
- Substantivo, não frase.
- Vocabulário humano (memória core), nunca "Ativo" genérico.

| ✅ | ❌ |
|---|---|
| Em dia | Status: Ativo |
| Atenção | Requer ação do cliente |
| Acima do prazo | Atrasado / Crítico |
| Resolvido | Finalizado com sucesso |
| Pendente | Aguardando resposta do usuário |
| Em análise | Sendo avaliado pela equipe |

---

## 10. Formulários

- **Label** acima do input, 1–2 palavras, sem dois-pontos.
- **Placeholder** mostra exemplo, não repete label. "Ex: 11 99999-0000".
- **Helper** abaixo, opcional, apenas se reduz erro.
- **Erro de campo** específico. "E-mail inválido" — não "Campo obrigatório".
- **Botão de envio** descreve o resultado. "Enviar resposta", não "Enviar".

---

## 11. Datas e tempo

- Relativo curto até 7 dias: "agora", "há 5 min", "há 2h", "ontem", "há 3 dias".
- Absoluto curto depois: "12 mar", "12 mar 2025" se outro ano.
- Sem "Há aproximadamente cerca de...".
- Prazos: ver `mobile-micro-metrics`.

---

## 12. Tom de voz

- **Adulto, calmo, neutro.** Nem formal demais, nem casual demais.
- **Não usa "nós" para falar de funcionalidades.** "Salvamos sua decisão" → "Decisão registrada".
- **Usa "você" só quando necessário.** "Sua senha foi atualizada" → "Senha atualizada".
- **Sem emojis em texto operacional.** Permitido apenas em mensagens humanas dentro de chamados.

---

## 13. PR checklist (binário)

- [ ] H1 da tela tem 1–3 palavras, substantivo direto, sem "Meus/Minhas"?
- [ ] Nenhum CTA usa "Gerenciar", "Explorar", "Saiba mais", "Continue"?
- [ ] Todo CTA é verbo + objeto, máx 3 palavras?
- [ ] CTA destrutivo nomeia o que destrói?
- [ ] Empty state tem 3 linhas e zero motivação?
- [ ] Erros mostram o que aconteceu + como resolver, sem código técnico?
- [ ] Confirmações estão no passado, sem "!" nem emoji?
- [ ] Status usam vocabulário humano, nunca "Ativo" genérico?
- [ ] Nenhum texto contém "Timeline"?
- [ ] Em `/client/*`, nenhum texto financeiro proibido?
- [ ] Nenhuma descrição secundária passa de 60 caracteres?
- [ ] Nenhum anglicismo desnecessário (Upload, Submit, Logout)?

---

## 14. Vetos absolutos

- "Ops!" / "Algo deu errado" / "Tudo certo!"
- "Vamos lá" / "Bora" / "Continue" / "Próximo passo"
- "Gerenciar" / "Explorar" / "Acompanhar melhor" / "Saiba mais"
- "Clique aqui" / "Toque aqui" como CTA
- Emojis decorativos em UI operacional
- Exclamações em confirmações
- Stack trace, código de erro ou UUID visível ao usuário
- "Timeline" na UI
- Vocabulário financeiro em `/client/*`
- "KLIA HUB" repetido em telas internas

---

## 15. Escopo

Aplica-se a:
- Todas as rotas `/client/*` em <768px
- Toasts, dialogs, sheets, empty states, erros, labels de form, CTAs, badges

Não se aplica a:
- Console/logs (técnicos, devem ser explícitos)
- E-mails transacionais (regras próprias)
- Conteúdo gerado por humanos dentro de chamados

Quando em dúvida: **corte texto, não adicione.**
