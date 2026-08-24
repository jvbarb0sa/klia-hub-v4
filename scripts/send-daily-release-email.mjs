#!/usr/bin/env node
/**
 * KLIA HUB ► Envio de E-mail Diário de Lançamento & Fechamento de Engenharia (20h)
 * 
 * Design Limpo e Profissional (Clean White Header):
 *   - Cabeçalho limpo sobre fundo branco (#ffffff)
 *   - Logo textual pura: KLIA HUB
 *   - Destinatários: Lucas Lessa, João Victor (Corporativos + Pessoal)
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

const subject = `${IS_TEST ? '[HOMOLOGAÇÃO] ' : ''}KLIA HUB — Fechamento Diário de Engenharia · ${todayFormatted}`;

const htmlBody = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KLIA HUB — Fechamento Diário</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f4f4f5; color: #18181b; margin: 0; padding: 32px 12px; -webkit-font-smoothing: antialiased; }
    .wrapper { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05); }
    
    /* Header Limpo em Fundo Branco */
    .header { padding: 32px 32px 24px; background: #ffffff; border-bottom: 1px solid #e4e4e7; }
    .brand-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
    .brand-name { font-size: 18px; font-weight: 800; color: #09090b; tracking: -0.03em; letter-spacing: -0.5px; }
    .brand-name span { color: #ea580c; }
    .version-tag { font-family: SFMono-Regular, Consolas, monospace; font-size: 11px; font-weight: 600; color: #52525b; background: #f4f4f5; padding: 3px 8px; border-radius: 4px; border: 1px solid #e4e4e7; }
    
    .title { font-size: 22px; font-weight: 700; color: #09090b; margin: 0 0 6px 0; letter-spacing: -0.02em; line-height: 1.3; }
    .meta { font-size: 13px; color: #71717a; margin: 0; }
    
    /* Banner de Teste */
    .test-banner { margin: 20px 32px 0; padding: 12px 16px; background: #fff7ed; border-left: 3px solid #ea580c; border-radius: 4px; font-size: 13px; color: #9a3412; line-height: 1.5; }
    
    /* Corpo das Mudanças */
    .content { padding: 24px 32px 32px; background: #ffffff; }
    .section-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; margin: 24px 0 12px 0; padding-bottom: 6px; border-bottom: 1px solid #f4f4f5; }
    .sec-features { color: #166534; }
    .sec-enhancements { color: #1d4ed8; }
    .sec-fixes { color: #c2410c; }
    
    .item { margin-bottom: 12px; padding: 12px 16px; background: #fafafa; border: 1px solid #f4f4f5; border-radius: 8px; }
    .item-h { font-size: 13.5px; font-weight: 600; color: #09090b; margin: 0 0 4px 0; }
    .item-p { font-size: 12.5px; color: #52525b; margin: 0; line-height: 1.5; }
    
    /* Rodapé */
    .footer { padding: 20px 32px; background: #fafafa; border-top: 1px solid #e4e4e7; font-size: 11px; color: #71717a; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="wrapper">
    <!-- Header Branco Limpo -->
    <div class="header">
      <div class="brand-row">
        <div class="brand-name">KLIA <span>HUB</span></div>
        <span class="version-tag">v1.6.0</span>
      </div>
      <h1 class="title">Relatório Diário de Engenharia & Lançamentos</h1>
      <p class="meta">${todayFormatted} · Responsável: <strong>${TESTER_NAME}</strong></p>
    </div>

    ${IS_TEST ? `
    <!-- Aviso de Teste -->
    <div class="test-banner">
      <strong>Teste de Novas Features:</strong> Este e-mail é um teste de disparo automático realizado por <strong>${TESTER_NAME}</strong> para homologação da rotina diária das 20h do KLIA HUB.
    </div>
    ` : ''}

    <!-- Conteúdo -->
    <div class="content">
      
      <!-- Novidades -->
      <div class="section-title sec-features">🟢 Novidades (Features)</div>
      
      <div class="item">
        <h4 class="item-h">Automação de Backup do Banco & Auditoria DNS de E-mail</h4>
        <p class="item-p">Implementado o script de backup diário automatizado da base PostgreSQL (<code>npm run db:backup</code>) e o validador de reputação de e-mail SPF/DKIM/DMARC (<code>npm run check:email-dns</code>) para garantir a saúde do domínio e resiliência de dados.</p>
      </div>

      <div class="item">
        <h4 class="item-h">Trava de Segurança com Modal de Confirmação em Compras</h4>
        <p class="item-p">Adicionado modal de confirmação explícito (<code>AlertDialog</code>) na tela de solicitações de compra antes de realizar a baixa e entrada de mercadorias no estoque físico da obra.</p>
      </div>

      <!-- Melhorias -->
      <div class="section-title sec-enhancements">🔵 Melhorias de UX & Performance</div>

      <div class="item">
        <h4 class="item-h">Alternância de Densidade & Tipografia Tabular no Estoque</h4>
        <p class="item-p">Desenvolvida a alternância dinâmica de densidade entre o modo compacto (32px) e o modo padrão, integrando alinhamento numérico em coluna via <code>tabular-nums font-mono</code>.</p>
      </div>

      <div class="item">
        <h4 class="item-h">Acessibilidade Completa WCAG AA por Teclado</h4>
        <p class="item-p">Inclusão de suporte total a navegação e operação por teclado (<code>role="button"</code>, <code>tabIndex={0}</code>, <code>aria-expanded</code>, <code>onKeyDown</code>) nas tabelas operacionais de Estoque e Compras.</p>
      </div>

      <div class="item">
        <h4 class="item-h">Alinhamento Pixel-Perfect de Cabeçalhos de Grupo</h4>
        <p class="item-p">Padronização da posição fixada de cabeçalhos de grupos de materiais em <code>sticky top-[40px]</code>, eliminando sobreposições visuais em diferentes escalas de zoom.</p>
      </div>

      <!-- Correções -->
      <div class="section-title sec-fixes">🟠 Correções & Estabilidade</div>

      <div class="item">
        <h4 class="item-h">Reset Automático de Linhas na Busca & Trava do Progresso</h4>
        <p class="item-p">Ajuste no estado de linhas expandidas para ocultar detalhamentos ao alterar o filtro de pesquisa, e limitação estrita da barra de progresso entre 0% e 100%.</p>
      </div>

      <div class="item">
        <h4 class="item-h">Parsing Seguro de Data & Proteção contra Null Pointer</h4>
        <p class="item-p">Criada a função defensiva <code>formatDateSafe</code> com suporte a fallback e tratativa de segurança contra falhas de renderização por campos de fornecedor ausentes.</p>
      </div>

    </div>

    <!-- Rodapé Limpo -->
    <div class="footer">
      <p style="margin: 0 0 4px 0; font-weight: 600; color: #3f3f46;">KLIA HUB · Plataforma de Gestão e Engenharia de Suprimentos</p>
      <p style="margin: 0; font-family: SFMono-Regular, Consolas, monospace; font-size: 10.5px;">
        Sincronizado no GitHub: branch <code>fix/noreply-email-alias-and-db-backup</code><br />
        Destinatários: ${RECIPIENTS.join(', ')}
      </p>
    </div>
  </div>
</body>
</html>`;

console.log('---------------------------------------------------------');
console.log('KLIA HUB ► E-MAIL DIÁRIO DE LANÇAMENTO (DESIGN LIMPO BRANCO)');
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
}
