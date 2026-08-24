#!/usr/bin/env node
/**
 * KLIA HUB ► Envio de E-mail Diário de Lançamento & Fechamento de Engenharia (20h)
 * 
 * Identidade Visual Premium FCS-Studio / KLIA HUB:
 *   - Dark-first (#09090b / #121216)
 *   - Cor Primária: Coral Red #FF5948 (Brand KLIA HUB)
 *   - Tipografia: Inter / System UI + Monospace para Métricas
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
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #09090b; color: #f4f4f5; margin: 0; padding: 32px 12px; -webkit-font-smoothing: antialiased; }
    .wrapper { max-width: 620px; margin: 0 auto; background: #121216; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 14px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.6); }
    
    /* Header Brand */
    .header { padding: 32px 32px 24px; background: linear-gradient(180deg, #18181f 0%, #121216 100%); border-bottom: 1px solid rgba(255, 255, 255, 0.08); position: relative; }
    .brand-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
    .logo-badge { display: inline-flex; align-items: center; gap: 8px; font-weight: 800; font-size: 16px; letter-spacing: -0.02em; color: #ffffff; text-decoration: none; }
    .logo-icon { width: 28px; height: 28px; background: #FF5948; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center; color: #ffffff; font-weight: 900; font-size: 14px; }
    .tag-version { display: inline-block; background: rgba(255, 89, 72, 0.12); border: 1px solid rgba(255, 89, 72, 0.3); color: #FF5948; font-size: 11px; font-family: SFMono-Regular, Consolas, monospace; font-weight: 700; padding: 3px 10px; border-radius: 20px; }
    
    .hero-title { font-size: 22px; font-weight: 700; color: #ffffff; margin: 0 0 6px 0; letter-spacing: -0.02em; line-height: 1.3; }
    .hero-meta { font-size: 13px; color: #a1a1aa; margin: 0; display: flex; align-items: center; gap: 12px; }
    
    /* Test Callout Banner */
    .tester-banner { margin: 24px 32px 0; padding: 14px 18px; background: rgba(255, 89, 72, 0.08); border-left: 3px solid #FF5948; border-radius: 6px; font-size: 13px; color: #e4e4e7; line-height: 1.5; }
    
    /* Metrics Summary Bar */
    .metrics-bar { display: flex; gap: 12px; padding: 20px 32px 0; }
    .metric-pill { flex: 1; background: #18181f; border: 1px solid rgba(255, 255, 255, 0.06); border-radius: 8px; padding: 10px 14px; text-align: center; }
    .metric-num { font-family: SFMono-Regular, Consolas, monospace; font-size: 18px; font-weight: 700; display: block; }
    .metric-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #a1a1aa; margin-top: 2px; }
    
    /* Body Sections */
    .content { padding: 24px 32px 32px; }
    .section-head { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.12em; margin: 28px 0 14px 0; padding-bottom: 8px; border-bottom: 1px solid rgba(255, 255, 255, 0.06); display: flex; align-items: center; justify-content: space-between; }
    .head-features { color: #10b981; }
    .head-enhancements { color: #3b82f6; }
    .head-fixes { color: #FF5948; }
    
    /* List Item Cards */
    .item-card { background: #18181f; border: 1px solid rgba(255, 255, 255, 0.06); border-radius: 8px; padding: 14px 16px; margin-bottom: 10px; }
    .item-title { font-size: 13.5px; font-weight: 600; color: #ffffff; margin: 0 0 4px 0; }
    .item-desc { font-size: 12.5px; color: #a1a1aa; margin: 0; line-height: 1.5; }
    
    /* Footer */
    .footer { padding: 24px 32px; background: #0c0c0e; border-top: 1px solid rgba(255, 255, 255, 0.06); font-size: 11px; color: #71717a; line-height: 1.6; }
    .footer-brand { color: #a1a1aa; font-weight: 600; }
  </style>
</head>
<body>
  <div class="wrapper">
    <!-- Header -->
    <div class="header">
      <div class="brand-bar">
        <div class="logo-badge">
          <span class="logo-icon">K</span>
          <span>KLIA <span style="color:#FF5948;">HUB</span></span>
        </div>
        <span class="tag-version">v1.6.0 · STABLE</span>
      </div>
      <h1 class="hero-title">Relatório Diário de Engenharia & Lançamentos</h1>
      <p class="hero-meta">
        <span>${todayFormatted}</span>
        <span>·</span>
        <span>Responsável: <strong>${TESTER_NAME}</strong></span>
      </p>
    </div>

    ${IS_TEST ? `
    <!-- Test Notice -->
    <div class="tester-banner">
      <strong>⚡ Homologação Diária de Lançamentos:</strong> Este e-mail é um teste de disparo automático realizado por <strong>${TESTER_NAME}</strong> para validação da rotina diária das 20h do KLIA HUB.
    </div>
    ` : ''}

    <!-- Metrics Bar -->
    <div class="metrics-bar">
      <div class="metric-pill">
        <span class="metric-num" style="color: #10b981;">2</span>
        <span class="metric-label">Novidades</span>
      </div>
      <div class="metric-pill">
        <span class="metric-num" style="color: #3b82f6;">3</span>
        <span class="metric-label">Melhorias</span>
      </div>
      <div class="metric-pill">
        <span class="metric-num" style="color: #FF5948;">2</span>
        <span class="metric-label">Correções</span>
      </div>
    </div>

    <!-- Content -->
    <div class="content">
      
      <!-- Features Section -->
      <div class="section-head head-features">
        <span>🟢 Novidades (Features)</span>
        <span style="font-family: monospace; font-size: 10px; opacity: 0.7;">02 ITENS</span>
      </div>
      
      <div class="item-card">
        <h4 class="item-title">Automação de Backup do Banco & Auditoria DNS de E-mail</h4>
        <p class="item-desc">Implementado o script de backup diário automatizado da base PostgreSQL (<code>npm run db:backup</code>) e o validador de reputação de e-mail SPF/DKIM/DMARC (<code>npm run check:email-dns</code>) para garantir a saúde do domínio e resiliência de dados.</p>
      </div>

      <div class="item-card">
        <h4 class="item-title">Trava de Segurança com Modal de Confirmação em Compras</h4>
        <p class="item-desc">Adicionado modal de confirmação explícito (<code>AlertDialog</code>) na tela de solicitações de compra antes de realizar a baixa e entrada de mercadorias no estoque físico da obra.</p>
      </div>

      <!-- Enhancements Section -->
      <div class="section-head head-enhancements">
        <span>🔵 Melhorias de Performance & UX</span>
        <span style="font-family: monospace; font-size: 10px; opacity: 0.7;">03 ITENS</span>
      </div>

      <div class="item-card">
        <h4 class="item-title">Alternância de Densidade & Tipografia Tabular no Estoque</h4>
        <p class="item-desc">Desenvolvida a alternância dinâmica de densidade entre o modo compacto (32px) e o modo padrão, integrando alinhamento numérico em coluna via <code>tabular-nums font-mono</code>.</p>
      </div>

      <div class="item-card">
        <h4 class="item-title">Acessibilidade Completa WCAG AA por Teclado</h4>
        <p class="item-desc">Inclusão de suporte total a navegação e operação por teclado (<code>role="button"</code>, <code>tabIndex={0}</code>, <code>aria-expanded</code>, <code>onKeyDown</code>) nas tabelas operacionais de Estoque e Compras.</p>
      </div>

      <div class="item-card">
        <h4 class="item-title">Alinhamento Pixel-Perfect de Cabeçalhos de Grupo</h4>
        <p class="item-desc">Padronização da posição fixada de cabeçalhos de grupos de materiais em <code>sticky top-[40px]</code>, eliminando sobreposições visuais em diferentes escalas de zoom.</p>
      </div>

      <!-- Fixes Section -->
      <div class="section-head head-fixes">
        <span>🟠 Correções & Estabilidade</span>
        <span style="font-family: monospace; font-size: 10px; opacity: 0.7;">02 ITENS</span>
      </div>

      <div class="item-card">
        <h4 class="item-title">Reset Automático de Linhas na Busca & Trava do Progresso</h4>
        <p class="item-desc">Ajuste no estado de linhas expandidas para ocultar detalhamentos ao alterar o filtro de pesquisa, e limitação estrita da barra de progresso entre 0% e 100%.</p>
      </div>

      <div class="item-card">
        <h4 class="item-title">Parsing Seguro de Data & Proteção contra Null Pointer</h4>
        <p class="item-desc">Criada a função defensiva <code>formatDateSafe</code> com suporte a fallback e tratativa de segurança contra falhas de renderização por campos de fornecedor ausentes.</p>
      </div>

    </div>

    <!-- Footer -->
    <div class="footer">
      <p style="margin: 0 0 6px 0;">
        <span class="footer-brand">KLIA HUB</span> · Plataforma de Gestão e Engenharia de Suprimentos
      </p>
      <p style="margin: 0; font-family: SFMono-Regular, Consolas, monospace; font-size: 10.5px; opacity: 0.8;">
        GitHub: branch <span style="color: #FF5948;">fix/noreply-email-alias-and-db-backup</span> (commit 71a2c05f)<br />
        Destinatários: ${RECIPIENTS.join(', ')}
      </p>
    </div>
  </div>
</body>
</html>`;

console.log('---------------------------------------------------------');
console.log('KLIA HUB ► E-MAIL DIÁRIO DE LANÇAMENTO (DESIGN PREMIUM)');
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
