## Objetivo

Todo dia útil às **18:00 (horário de Brasília)**, disparar para uma lista fixa de e-mails (e depois WhatsApp) um resumo do dia contendo:

1. **O que foi feito hoje** — etapas concluídas, custos lançados, pagamentos registrados, documentos enviados, atualizações postadas, mensagens trocadas.
2. **O que precisa ser feito amanhã** — etapas com prazo amanhã, aprovações pendentes, parcelas vencendo.
3. **Alertas críticos** — projetos em risco, etapas bloqueadas/atrasadas, equipe sobrecarregada.
4. **KPIs do dia** — nº de projetos ativos, taxa de conclusão geral, valor recebido hoje, valor a receber amanhã.

## Faseamento

### Fase 1 — E-mail (entrego agora)

Uso a infra de e-mail já configurada no KL Hub. Sem custo, sem novas chaves.

**Componentes:**

1. **Tabela `daily_digest_recipients`** (nova)
   - Lista fixa de e-mails que recebem o resumo. Você gerencia em **Configurações → Resumo Diário** (UI nova, simples: adicionar/remover e-mail, ativar/desativar).
   - Campos: `email`, `name`, `active`, `created_by`.
   - RLS: só usuários internos leem/escrevem.

2. **Edge Function `daily-operations-digest`**
   - Lê janelas de tempo: "hoje" (00:00–18:00 BRT) e "amanhã" (00:00–23:59 BRT do dia seguinte).
   - Consulta agregada em `stages`, `costs`, `payments`, `documents`, `project_updates`, `messages`, `approvals`, `installments`, `projects`.
   - Monta o conteúdo, registra em `daily_digest_log` (auditoria: o que foi enviado, para quem, quando, status).
   - Para cada destinatário ativo: dispara `send-transactional-email` com template `daily-operations-digest` e `idempotencyKey = daily-digest-${YYYY-MM-DD}-${email}` (idempotente — se rodar duas vezes no mesmo dia não duplica).

3. **Template React Email `daily-operations-digest.tsx`**
   - Visual sóbrio, fiel ao DS do KL Hub (Black Haze, laranja KL, sem gradiente, border-radius 6px).
   - Estrutura: cabeçalho com data → 4 seções (Feito hoje / Para amanhã / Alertas / KPIs) → link "Abrir KL Hub".
   - Dados passados via `templateData`.

4. **Cron job pg_cron diário às 18:00 BRT (21:00 UTC), seg–sex**
   - `0 21 * * 1-5` chama a Edge Function via `net.http_post`.
   - Inserido via `supabase--insert` (não migration), porque carrega service key específica do projeto.

5. **UI mínima em `/internal/settings/integrations`** (já existe a seção Integrações)
   - Card novo "Resumo Diário Operacional": toggle ativo/inativo (global), lista de destinatários com add/remove, botão "Enviar agora (teste)" que dispara para o usuário logado.

### Fase 2 — WhatsApp (próxima conversa, depois que você decidir o provedor)

WhatsApp **não tem suporte nativo no Lovable** sem provedor externo. Duas opções viáveis para Brasil:

- **Z-API / Evolution API** (recomendado p/ Brasil): R$ ~50–100/mês, sem aprovação Meta, manda mensagens livres a partir de um número WhatsApp comum. Mais simples e barato.
- **Twilio WhatsApp Business**: precisa template pré-aprovado pela Meta, número WhatsApp Business verificado, custo por mensagem (~US$ 0,005–0,08). Mais formal, melhor pra escala.

Quando você escolher, eu adapto a Edge Function para também enviar o mesmo resumo (versão texto compactada) via API do provedor. Só preciso da chave de API + número/instância.

## Detalhes técnicos

### Consultas SQL (por janela de tempo)

- **Feito hoje**: `stages` com `completed_at >= hoje 00:00`, `costs/payments` com `created_at >= hoje 00:00`, `documents` com `uploaded_at >= hoje 00:00`, `project_updates` com `created_at >= hoje 00:00`.
- **Para amanhã**: `stages` com `end_date = amanhã AND status != completed`, `installments` com `due_date = amanhã AND status != paid`, `approvals` com `status = pending` e idade > 24h.
- **Alertas**: `projects.status IN ('risk','lost')`, `stages.status = 'blocked'`, `installments.status = 'overdue'`, etapas com `end_date < hoje AND status != completed`.
- **KPIs**: count de `projects WHERE status = 'active'`, sum de `payments.amount WHERE paid_at::date = hoje`, sum de `installments.amount WHERE due_date = amanhã AND status != paid`.

### Segurança

- Edge function exige JWT só na rota manual ("Enviar agora") — no cron usa service role key no header (Vault).
- Validação Zod no body do trigger manual (Zod no `recipients` opcional).
- Sem dado de cliente externo no e-mail (segue a regra do portal cliente; mas este é resumo **interno**, então pode incluir financeiro normalmente).

### Custos e limites

- E-mail: 0. Infra Lovable Cloud já paga.
- WhatsApp Z-API: ~R$ 70/mês fixo.
- WhatsApp Twilio: ~R$ 0,40 por mensagem (US$ 0,08).

## Não-objetivos (deliberadamente fora do escopo agora)

- Personalização por destinatário (cada um vê os seus projetos) — versão 1 manda o mesmo resumo global pra todos da lista.
- Resumo em PDF anexo — não há suporte a anexo na infra de e-mail; se quiser, depois exponho um link "baixar PDF" no e-mail.
- Resumo semanal/mensal — já existe relatório semanal automatizado (`automated-weekly-reports`); este é diário e mais operacional.
- Push no celular do app — você não tem app nativo; web push já existe via notifications, mas é separado.

## O que preciso de você antes de implementar

Nada. Posso seguir direto com a Fase 1 (e-mail) assim que você aprovar este plano. A lista de e-mails você adiciona pela UI depois que estiver pronto. Para WhatsApp (Fase 2), me diga quando quiser e qual provedor.
