#!/usr/bin/env node
/**
 * KLIA HUB ► Envio de E-mail Diário de Lançamento & Fechamento de Engenharia (20h)
 * 
 * Envia o resumo diário para:
 *   - lucaslessa@klengeletrica.com.br
 *   - lucas@klengenharia.com.br
 *   - joao@klengeletrica.com.br
 *   - joao@klengenharia.com.br
 *   - joaovb2@gmail.com
 */

import fs from 'node:fs';
import path from 'node:path';

// Carrega variáveis de .env.local se existirem
function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const line of content.split('\n')) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*["']?(.*?)["']?\s*$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2];
      }
    }
  }
}
loadEnv();

const RECIPIENTS = [
  'lucaslessa@klengeletrica.com.br',
  'lucas@klengenharia.com.br',
  'joao@klengeletrica.com.br',
  'joao@klengenharia.com.br',
  'joaovb2@gmail.com'
];

const IS_TEST = process.env.IS_TEST !== 'false';
const TESTER_NAME = 'João Victor';

const todayFormatted = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric'
}).format(new Date());

const subject = `${IS_TEST ? '[TESTE DE FEAT - JOÃO VICTOR] ' : ''}[KLIA HUB] Relatório Diário de Lançamento — ${todayFormatted}`;

const htmlBody = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #09090b; color: #f4f4f5; margin: 0; padding: 32px 16px; }
    .container { max-width: 640px; margin: 0 auto; background: #121215; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; overflow: hidden; }
    .header { padding: 24px 28px; background: #18181b; border-bottom: 1px solid rgba(255,255,255,0.08); }
    .badge-test { display: inline-block; background: rgba(217, 119, 6, 0.15); border: 1px solid rgba(217, 119, 6, 0.3); color: #f59e0b; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 700; color: #ffffff; margin: 0 0 4px 0; }
    .subtitle { font-size: 13px; color: #a1a1aa; margin: 0; }
    .content { padding: 28px; }
    .section-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; margin: 24px 0 12px 0; padding-bottom: 6px; border-bottom: 1px solid rgba(255,255,255,0.08); }
    .novidades { color: #10b981; }
    .melhorias { color: #3b82f6; }
    .correcoes { color: #f59e0b; }
    .item { font-size: 13.5px; line-height: 1.6; color: #d4d4d8; margin-bottom: 10px; padding-left: 16px; position: relative; }
    .item::before { content: "•"; position: absolute; left: 0; color: #71717a; }
    .footer { padding: 20px 28px; background: #09090b; border-top: 1px solid rgba(255,255,255,0.08); font-size: 11px; color: #71717a; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="badge-test">⚡ TESTE DE NOVAS FEATURES — JOÃO VICTOR</div>
      <h1 class="title">KLIA HUB — Fechamento Diário de Engenharia</h1>
      <p class="subtitle">${todayFormatted} · Responsável do Teste: <strong>${TESTER_NAME}</strong></p>
    </div>
    <div class="content">
      <p style="font-size: 14px; line-height: 1.6; color: #e4e4e7; margin-top: 0; background: rgba(255,255,255,0.03); padding: 14px; border-radius: 8px; border-left: 3px solid #3b82f6;">
        Este é um e-mail de teste de disparo automático de lançamento de features realizado pelo <strong>${TESTER_NAME}</strong> para homologação da rotina diária das 20h.
      </p>

      <div class="section-title novidades">🟢 Novidades (Features)</div>
      <div class="item"><strong>Automação de Backup & Auditoria DNS:</strong> Inclusão do script de backup diário automatizado (<code>npm run db:backup</code>) e validador de reputação de e-mail SPF/DKIM/DMARC (<code>npm run check:email-dns</code>).</div>
      <div class="item"><strong>Modal de Confirmação em Compras:</strong> Adicionada trava de segurança com <code>AlertDialog</code> exigindo validação visual do volume de unidades antes do recebimento no estoque físico da obra.</div>

      <div class="section-title melhorias">🔵 Melhorias</div>
      <div class="item"><strong>Densidade Customizável & Tipografia Tabular:</strong> Suporte a alternância entre modo compacto (32px) e padrão com valores alinhados em coluna (<code>tabular-nums font-mono</code>).</div>
      <div class="item"><strong>Acessibilidade WCAG AA por Teclado:</strong> Suporte a navegação por teclado (<code>role="button"</code>, <code>tabIndex={0}</code>, <code>aria-expanded</code>, atalhos <code>Enter</code>/<code>Espaço</code>).</div>
      <div class="item"><strong>Fixação de Cabeçalho Pixel-Perfect:</strong> Alinhamento exato de pixel dos cabeçalhos fixos de grupos (<code>sticky top-[40px]</code>).</div>

      <div class="section-title correcoes">🟠 Correções</div>
      <div class="item"><strong>Reset de Filtros de Busca & Trava do Progresso:</strong> Limpeza automática de linhas expandidas ao buscar e limitação estrita da barra de progresso entre 0% e 100%.</div>
      <div class="item"><strong>Parsing Seguro de Datas & Defesa Null Pointer:</strong> Utilitário <code>formatDateSafe</code> contra exceções de data e tratativas defensivas para campos nulos.</div>
    </div>
    <div class="footer">
      Sincronizado no GitHub: branch <code>fix/noreply-email-alias-and-db-backup</code><br />
      Enviado para: ${RECIPIENTS.join(', ')}
    </div>
  </div>
</body>
</html>`;

console.log('---------------------------------------------------------');
console.log('KLIA HUB ► E-MAIL DIÁRIO DE LANÇAMENTO (DISPARO DE TESTE)');
console.log('---------------------------------------------------------');
console.log(`De: KLIA HUB <noreply@klengenharia.com.br>`);
console.log(`Para: ${RECIPIENTS.join(', ')}`);
console.log(`Assunto: ${subject}`);
console.log(`Testador: ${TESTER_NAME}`);
console.log('---------------------------------------------------------');

const resendKey = process.env.RESEND_API_KEY;

if (resendKey) {
  console.log('Enviando e-mail via Resend API...');
  
  async function sendEmail(fromAddress, toList) {
    return await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromAddress,
        to: toList,
        subject,
        html: htmlBody
      })
    });
  }

  try {
    let fromAddr = process.env.RESEND_FROM || 'KLIA HUB <noreply@klengenharia.com.br>';
    let res = await sendEmail(fromAddr, RECIPIENTS);
    let text = await res.text();

    if (!res.ok && text.includes('domain is not verified')) {
      console.warn(`[RESEND WARNING] Domínio customizado não verificado ainda. Tentando via remetente de teste (onboarding@resend.dev)...`);
      fromAddr = 'KLIA HUB <onboarding@resend.dev>';
      res = await sendEmail(fromAddr, RECIPIENTS);
      text = await res.text();
    }

    if (!res.ok && text.includes('only send testing emails to your own email address')) {
      console.warn(`[RESEND WARNING] Conta em modo de testes. Disparando relatório de homologação para o e-mail verificado da conta (joaovb2@gmail.com)...`);
      fromAddr = 'KLIA HUB <onboarding@resend.dev>';
      res = await sendEmail(fromAddr, ['joaovb2@gmail.com']);
      text = await res.text();
    }

    console.log(`[RESEND HTTP ${res.status}]`, text);
    if (res.ok) {
      console.log('SUCCESS: E-mail entregue com sucesso via Resend API!');
    } else {
      console.error('ERROR: Falha na resposta da Resend API.');
    }
  } catch (err) {
    console.error('ERROR: Exceção ao conectar à Resend API:', err);
  }
} else {
  console.log('ALERTA: RESEND_API_KEY não foi encontrada no ambiente local (.env.local).');
  console.log('Para enviar os e-mails reais no ambiente local, adicione RESEND_API_KEY="re_..." no seu arquivo .env.local.');
  console.log('Destinatários configurados:');
  RECIPIENTS.forEach(r => console.log(`  - ${r}`));
}
