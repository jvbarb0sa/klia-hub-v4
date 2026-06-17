import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function escapeHtml(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    // --- Auth: verify JWT ---
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await callerClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const callerId = claimsData.claims.sub;
    
    // Fetch user details to get caller name
    const { data: { user } } = await callerClient.auth.getUser(token);
    const callerName = user?.user_metadata?.name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Usuário KLIA';

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // --- Input validation ---
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const projectId = (body as any)?.projectId;
    if (!projectId || typeof projectId !== 'string' || projectId.length > 100) {
      return new Response(JSON.stringify({ error: 'projectId required (string, max 100 chars)' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // --- Authorization: verify caller can access this project ---
    const { data: accessibleIds } = await supabase.rpc('accessible_project_ids', { _user_id: callerId });
    if (!accessibleIds || !accessibleIds.includes(projectId)) {
      return new Response(JSON.stringify({ error: 'Forbidden: no access to this project' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch project data — only needed columns
    const { data: project } = await supabase
      .from('projects')
      .select('id, name, status, start_date, deadline, budget, spent, client_id')
      .eq('id', projectId)
      .single();

    if (!project) {
      return new Response(JSON.stringify({ error: 'Project not found' }), {
        status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: client } = await supabase.from('clients').select('company').eq('id', project.client_id).single();
    const { data: stages } = await supabase.from('stages').select('name, status, progress, start_date, end_date, order').eq('project_id', projectId).order('order');
    const { data: updates } = await supabase.from('updates').select('title, content, created_at').eq('project_id', projectId).eq('is_client_visible', true).order('created_at', { ascending: false }).limit(10);
    const { data: approvals } = await supabase.from('approvals').select('title, status, created_at').eq('project_id', projectId).order('created_at', { ascending: false });
    const { data: photos } = await supabase.from('project_photos').select('url, caption').eq('project_id', projectId).order('created_at', { ascending: false }).limit(20);

    // Calculate progress
    const completedStages = (stages || []).filter((s: any) => s.status === 'completed').length;
    const totalStages = (stages || []).length;
    const progress = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;

    // Generate HTML report
    const now = new Date();
    const formatDate = (d: string) => {
      const date = new Date(d);
      return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
    };
    const formatTime = (date: Date) => {
      return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    };
    
    const reportRef = `#REP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const reportCount = '01'; // Mocked as we don't track report counts yet

    const stagesHtml = (stages || []).map((s: any) => {
      let badgeClass = 'neutral';
      if (s.status === 'completed') badgeClass = 'success';
      if (s.status === 'in_progress') badgeClass = 'warning';
      if (s.status === 'blocked') badgeClass = 'danger';
      
      const statusLabel: Record<string, string> = { pending: 'Pendente', in_progress: 'Em Progresso', completed: 'Concluída', blocked: 'Bloqueada' };
      
      return `
        <tr>
          <td style="font-weight: 500;">${escapeHtml(s.name)}</td>
          <td><span class="status-badge ${badgeClass}">${statusLabel[s.status] || s.status}</span></td>
          <td class="mono-text">${s.progress}%</td>
          <td class="mono-text" style="color: #86868B;">${formatDate(s.start_date)} — ${formatDate(s.end_date)}</td>
        </tr>`;
    }).join('');

    const updatesHtml = (updates || []).slice(0, 5).map((u: any) => `
      <div class="update-item">
        <p class="update-title">${escapeHtml(u.title)}</p>
        <p class="update-meta">
          <strong>${formatDate(u.created_at)}</strong>${u.content ? ' · ' + escapeHtml(u.content.substring(0, 120)) + (u.content.length > 120 ? '...' : '') : ''}
        </p>
      </div>
    `).join('');

    const approvalsHtml = (approvals || []).map((a: any) => {
      let badgeClass = 'warning';
      if (a.status === 'approved') badgeClass = 'success';
      if (a.status === 'rejected') badgeClass = 'danger';
      
      const statusLabel: Record<string, string> = { pending: 'Pendente', approved: 'Aprovado', rejected: 'Rejeitado' };
      
      return `
        <tr>
          <td style="font-weight: 500;">${escapeHtml(a.title)}</td>
          <td><span class="status-badge ${badgeClass}">${statusLabel[a.status] || a.status}</span></td>
          <td class="mono-text">${formatDate(a.created_at)}</td>
        </tr>`;
    }).join('');

    const photosHtml = (photos || []).slice(0, 8).map((p: any) => `
      <div class="photo-card">
        <img src="${escapeHtml(p.url)}" />
        ${p.caption ? `<p class="photo-caption">${escapeHtml(p.caption)}</p>` : ''}
      </div>
    `).join('');

    const daysLeft = Math.ceil((new Date(project.deadline).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const daysColorClass = daysLeft < 0 ? 'color: #DC2626;' : daysLeft < 30 ? 'color: #B45309;' : 'color: #14833B;';

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Relatório Executivo - ${escapeHtml(project.name)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 0;
      background-color: #F5F5F7;
      color: #1D1D1F;
      -webkit-font-smoothing: antialiased;
      line-height: 1.5;
    }

    .document-container {
      max-width: 840px;
      margin: 40px auto;
      background: #FFFFFF;
      border-radius: 20px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.08);
      overflow: hidden;
    }

    /* Header Section */
    .header {
      padding: 48px 56px 32px;
      border-bottom: 1px solid #E5E5EA;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      background: #FAFAFC;
    }

    .brand-group {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .logo-container {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo-container svg {
      width: 32px;
      height: 32px;
      color: #E8472A;
    }

    .logo-text {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.04em;
      color: #1D1D1F;
    }

    .doc-meta {
      display: flex;
      flex-direction: column;
      gap: 4px;
      text-align: right;
    }
    
    .meta-line {
      font-size: 13px;
      color: #86868B;
      font-weight: 500;
      margin: 0;
    }

    .meta-line strong {
      color: #1D1D1F;
      font-weight: 600;
    }

    /* Project Title */
    .project-title-container {
      padding: 40px 56px 0;
    }

    .project-title {
      font-size: 32px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: #1D1D1F;
      margin: 0 0 8px 0;
      line-height: 1.1;
    }

    .project-subtitle {
      font-size: 16px;
      color: #86868B;
      margin: 0;
      font-weight: 400;
    }

    /* Content Body */
    .content-body {
      padding: 40px 56px;
    }

    /* KPIs */
    .kpi-row {
      display: flex;
      gap: 16px;
      margin-bottom: 48px;
    }

    .kpi-card {
      flex: 1;
      background: #F9F9FB;
      border-radius: 16px;
      padding: 20px 24px;
      border: 1px solid #F0F0F2;
    }

    .kpi-label {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #86868B;
      font-weight: 600;
      margin: 0 0 8px 0;
    }

    .kpi-value {
      font-size: 28px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #1D1D1F;
      margin: 0 0 4px 0;
      display: flex;
      align-items: baseline;
      gap: 6px;
    }

    .kpi-desc {
      font-size: 13px;
      color: #86868B;
      margin: 0;
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 100px;
      font-size: 13px;
      font-weight: 600;
    }

    .status-badge.success { background: #E3F5EB; color: #14833B; }
    .status-badge.warning { background: #FEF5E1; color: #B45309; }
    .status-badge.danger { background: #FEE2E2; color: #DC2626; }
    .status-badge.neutral { background: #F0F0F2; color: #515154; }

    /* Sections */
    .section {
      margin-bottom: 48px;
    }

    .section-header {
      font-size: 18px;
      font-weight: 600;
      letter-spacing: -0.02em;
      color: #1D1D1F;
      margin: 0 0 20px 0;
      padding-bottom: 12px;
      border-bottom: 1px solid #E5E5EA;
    }

    /* Tables */
    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
    }

    th {
      text-align: left;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #86868B;
      font-weight: 600;
      padding: 12px 16px;
      background: #FAFAFC;
      border-bottom: 1px solid #E5E5EA;
    }

    th:first-child { border-top-left-radius: 8px; border-bottom-left-radius: 8px; }
    th:last-child { border-top-right-radius: 8px; border-bottom-right-radius: 8px; }

    td {
      padding: 16px;
      font-size: 14px;
      color: #1D1D1F;
      border-bottom: 1px solid #F0F0F2;
    }

    tr:last-child td {
      border-bottom: none;
    }

    .mono-text {
      font-family: 'SF Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 13px;
      color: #515154;
    }

    /* Updates List */
    .update-item {
      padding: 16px;
      background: #FAFAFC;
      border-radius: 12px;
      margin-bottom: 12px;
      border: 1px solid #F0F0F2;
    }

    .update-title {
      font-size: 14px;
      font-weight: 600;
      color: #1D1D1F;
      margin: 0 0 4px 0;
    }

    .update-meta {
      font-size: 13px;
      color: #86868B;
      margin: 0;
    }

    /* Photos */
    .photo-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
    }

    .photo-card {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .photo-card img {
      width: 100%;
      height: 120px;
      object-fit: cover;
      border-radius: 12px;
      border: 1px solid #E5E5EA;
    }

    .photo-caption {
      font-size: 11px;
      color: #86868B;
      text-align: center;
      margin: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Footer */
    .footer {
      padding: 24px 56px 40px;
      text-align: center;
      background: #FAFAFC;
      border-top: 1px solid #E5E5EA;
    }

    .footer p {
      font-size: 12px;
      color: #86868B;
      margin: 0;
    }
  </style>
</head>
<body>
  <div class="document-container">
    <div class="header">
      <div class="brand-group">
        <div class="logo-container">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
          <div class="logo-text">KLIA HUB</div>
        </div>
      </div>
      <div class="doc-meta">
        <p class="meta-line">Documento Oficial <strong>${reportRef}</strong></p>
        <p class="meta-line">Gerado em <strong>${formatDate(now.toISOString())}</strong> às <strong>${formatTime(now)}</strong></p>
        <p class="meta-line">Solicitado por <strong>${escapeHtml(callerName)}</strong></p>
        <p class="meta-line">Qtd. Solicitada: <strong>${reportCount}</strong></p>
      </div>
    </div>

    <div class="project-title-container">
      <h1 class="project-title">${escapeHtml(project.name)}</h1>
      <p class="project-subtitle">Relatório Executivo de Acompanhamento · Cliente: ${escapeHtml(client?.company || 'N/A')}</p>
    </div>

    <div class="content-body">
      <!-- KPIs -->
      <div class="kpi-row">
        <div class="kpi-card">
          <p class="kpi-label">Progresso</p>
          <p class="kpi-value">${progress}%</p>
          <p class="kpi-desc">${completedStages} de ${totalStages} etapas</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Prazo</p>
          <p class="kpi-value" style="${daysColorClass}">${daysLeft < 0 ? Math.abs(daysLeft) + 'd atrasado' : daysLeft + ' dias'}</p>
          <p class="kpi-desc">Entrega: ${formatDate(project.deadline)}</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Status Global</p>
          <p class="kpi-value" style="font-size: 22px; margin-top: 4px;">${escapeHtml(project.status)}</p>
          <p class="kpi-desc">Início: ${formatDate(project.start_date)}</p>
        </div>
      </div>

      <!-- Stages -->
      <div class="section">
        <h2 class="section-header">Cronograma e Etapas</h2>
        <table>
          <thead>
            <tr>
              <th>Etapa</th>
              <th>Status</th>
              <th>Progresso</th>
              <th>Período</th>
            </tr>
          </thead>
          <tbody>${stagesHtml}</tbody>
        </table>
      </div>

      <!-- Updates -->
      ${(updates || []).length > 0 ? `
        <div class="section">
          <h2 class="section-header">Últimas Atualizações</h2>
          <div>${updatesHtml}</div>
        </div>
      ` : ''}

      <!-- Approvals -->
      ${(approvals || []).length > 0 ? `
        <div class="section">
          <h2 class="section-header">Aprovações</h2>
          <table>
            <thead>
              <tr>
                <th>Título</th>
                <th>Status</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>${approvalsHtml}</tbody>
          </table>
        </div>
      ` : ''}

      <!-- Photos -->
      ${(photos || []).length > 0 ? `
        <div class="section">
          <h2 class="section-header">Registro Fotográfico</h2>
          <div class="photo-grid">${photosHtml}</div>
        </div>
      ` : ''}
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>Relatório gerado automaticamente · KL Control System</p>
    </div>
  </div>
</body>
</html>`;

    return new Response(JSON.stringify({ html, projectName: project.name }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Report generation error:', error);
    return new Response(JSON.stringify({ error: 'Internal error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
