import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    // --- Auth for cron/internal: verify Authorization ---
    const authHeader = req.headers.get('Authorization');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;

    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    let authorized = false;

    if (token === serviceRoleKey) {
      authorized = true;
    } else {
      const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
      const callerClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: claimsData, error: claimsError } = await callerClient.auth.getClaims(token);
      if (!claimsError && claimsData?.claims) {
        const adminClient = createClient(supabaseUrl, serviceRoleKey);
        const { data: roleData } = await adminClient
          .from('user_roles')
          .select('role')
          .eq('user_id', claimsData.claims.sub)
          .eq('role', 'internal')
          .maybeSingle();
        if (roleData) authorized = true;
      }
    }

    if (!authorized) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Fetch all active projects — only needed columns
    const { data: projects, error: projErr } = await supabase
      .from('projects')
      .select('id, name, status, start_date, deadline, budget, spent, client_id')
      .in('status', ['active', 'risk', 'cooling']);

    if (projErr) throw projErr;
    if (!projects || projects.length === 0) {
      return new Response(JSON.stringify({ message: 'No active projects', sent: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const results: { projectId: string; projectName: string; emailCount: number; success: boolean }[] = [];

    for (const project of projects) {
      try {
        // Get client info — only needed columns
        const { data: client } = await supabase.from('clients').select('company').eq('id', project.client_id).single();
        if (!client) continue;

        // Get client users
        const { data: clientUsers } = await supabase.from('client_users').select('user_id').eq('client_id', project.client_id);
        if (!clientUsers || clientUsers.length === 0) continue;

        // Get emails via admin API
        const emailAddresses: string[] = [];
        for (const cu of clientUsers) {
          const { data: userData } = await supabase.auth.admin.getUserById(cu.user_id);
          if (userData?.user?.email) {
            emailAddresses.push(userData.user.email);
          }
        }
        if (emailAddresses.length === 0) continue;

        // Fetch project data — only needed columns
        const { data: stages } = await supabase.from('stages').select('name, status, progress, order').eq('project_id', project.id).order('order');
        const { data: updates } = await supabase.from('updates').select('title, content, created_at').eq('project_id', project.id).eq('is_client_visible', true).order('created_at', { ascending: false }).limit(5);
        const { data: approvals } = await supabase.from('approvals').select('title, status, created_at').eq('project_id', project.id).order('created_at', { ascending: false });
        const { data: photos } = await supabase.from('project_photos').select('url').eq('project_id', project.id).order('created_at', { ascending: false }).limit(8);

        // Calculate progress
        const completedStages = (stages || []).filter((s: any) => s.status === 'completed').length;
        const totalStages = (stages || []).length;
        const progress = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;

        const now = new Date();
        const formatDate = (d: string) => {
          const date = new Date(d);
          return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
        };

        const daysLeft = Math.ceil((new Date(project.deadline).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        const daysColor = daysLeft < 0 ? '#ef4444' : daysLeft < 30 ? '#f59e0b' : '#22c55e';

        // Build stages table
        const stagesHtml = (stages || []).map((s: any) => {
          const statusLabel: Record<string, string> = { pending: 'Pendente', in_progress: 'Em Progresso', completed: 'Concluída', blocked: 'Bloqueada' };
          const statusColor: Record<string, string> = { pending: '#6b7280', in_progress: '#f59e0b', completed: '#22c55e', blocked: '#ef4444' };
          return `<tr>
            <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;">${escapeHtml(s.name)}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;">
              <span style="color:${statusColor[s.status] || '#6b7280'};font-weight:600;">${statusLabel[s.status] || s.status}</span>
            </td>
            <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;font-family:monospace;">${s.progress}%</td>
          </tr>`;
        }).join('');

        const updatesHtml = (updates || []).map((u: any) => `
          <div style="padding:8px 0;border-bottom:1px solid #f3f4f6;">
            <p style="font-size:13px;font-weight:600;color:#1f2937;margin:0;">${escapeHtml(u.title)}</p>
            <p style="font-size:12px;color:#6b7280;margin:4px 0 0;">
              ${formatDate(u.created_at)}${u.content ? ', ' + escapeHtml(u.content.substring(0, 100)) + (u.content.length > 100 ? '...' : '') : ''}
            </p>
          </div>
        `).join('');

        // Pending approvals
        const pendingApprovals = (approvals || []).filter((a: any) => a.status === 'pending');
        const approvalsHtml = pendingApprovals.length > 0
          ? pendingApprovals.map((a: any) => `
            <div style="padding:8px 12px;background:#fffbeb;border-left:3px solid #f59e0b;margin-bottom:8px;border-radius:0 6px 6px 0;">
              <p style="font-size:13px;font-weight:600;color:#92400e;margin:0;">⏳ ${escapeHtml(a.title)}</p>
              <p style="font-size:11px;color:#6b7280;margin:2px 0 0;">Aguardando aprovação desde ${formatDate(a.created_at)}</p>
            </div>
          `).join('')
          : '';

        // Photos
        const photosHtml = (photos || []).slice(0, 4).map((p: any) => `
          <div style="display:inline-block;width:23%;margin:1%;vertical-align:top;">
            <img src="${escapeHtml(p.url)}" style="width:100%;height:100px;object-fit:cover;border-radius:6px;border:1px solid #e5e7eb;" />
          </div>
        `).join('');

        // Build email HTML
        const emailHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:640px;margin:0 auto;padding:20px;color:#1f2937;background:#f9fafb;">
  
  <div style="background:#fff;border-radius:12px;padding:32px 24px;border:1px solid #e5e7eb;">
    <!-- Header -->
    <div style="border-bottom:3px solid #e8472a;padding-bottom:16px;margin-bottom:24px;">
      <p style="font-size:11px;color:#e8472a;font-weight:700;text-transform:uppercase;margin:0 0 4px;">Relatório Semanal</p>
      <h1 style="font-size:22px;font-weight:800;color:#1f2937;margin:0;">${escapeHtml(project.name)}</h1>
      <p style="font-size:12px;color:#6b7280;margin:4px 0 0;">${escapeHtml(client.company)} · ${formatDate(now.toISOString())}</p>
    </div>

    <!-- KPIs -->
    <div style="display:flex;gap:12px;margin-bottom:24px;">
      <div style="flex:1;padding:14px;background:#f9fafb;border-radius:8px;text-align:center;">
        <p style="font-size:10px;color:#6b7280;margin:0;text-transform:uppercase;font-weight:600;">Progresso</p>
        <p style="font-size:24px;font-weight:800;color:#1f2937;margin:4px 0 0;font-family:monospace;">${progress}%</p>
        <p style="font-size:10px;color:#6b7280;margin:2px 0 0;">${completedStages}/${totalStages} etapas</p>
      </div>
      <div style="flex:1;padding:14px;background:#f9fafb;border-radius:8px;text-align:center;">
        <p style="font-size:10px;color:#6b7280;margin:0;text-transform:uppercase;font-weight:600;">Prazo</p>
        <p style="font-size:16px;font-weight:700;color:${daysColor};margin:4px 0 0;">${daysLeft < 0 ? Math.abs(daysLeft) + 'd atrasado' : daysLeft + ' dias'}</p>
        <p style="font-size:10px;color:#6b7280;margin:2px 0 0;">${formatDate(project.deadline)}</p>
      </div>
    </div>

    ${pendingApprovals.length > 0 ? `
    <div style="margin-bottom:24px;">
      <h2 style="font-size:14px;font-weight:700;color:#92400e;margin:0 0 10px;">🔔 ${pendingApprovals.length} aprovação(ões) pendente(s)</h2>
      ${approvalsHtml}
    </div>
    ` : ''}

    ${totalStages > 0 ? `
    <h2 style="font-size:14px;font-weight:700;color:#1f2937;margin:0 0 10px;border-bottom:1px solid #e5e7eb;padding-bottom:6px;">Etapas</h2>
    <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
      <thead><tr style="background:#f9fafb;">
        <th style="text-align:left;padding:6px 12px;font-size:10px;font-weight:700;color:#6b7280;text-transform:uppercase;">Etapa</th>
        <th style="text-align:left;padding:6px 12px;font-size:10px;font-weight:700;color:#6b7280;text-transform:uppercase;">Status</th>
        <th style="text-align:left;padding:6px 12px;font-size:10px;font-weight:700;color:#6b7280;text-transform:uppercase;">%</th>
      </tr></thead>
      <tbody>${stagesHtml}</tbody>
    </table>
    ` : ''}

    ${(updates || []).length > 0 ? `
    <h2 style="font-size:14px;font-weight:700;color:#1f2937;margin:0 0 10px;border-bottom:1px solid #e5e7eb;padding-bottom:6px;">Últimas Atualizações</h2>
    <div style="margin-bottom:24px;">${updatesHtml}</div>
    ` : ''}

    ${(photos || []).length > 0 ? `
    <h2 style="font-size:14px;font-weight:700;color:#1f2937;margin:0 0 10px;border-bottom:1px solid #e5e7eb;padding-bottom:6px;">Fotos Recentes</h2>
    <div style="margin-bottom:24px;">${photosHtml}</div>
    ` : ''}

    <div style="border-top:1px solid #e5e7eb;padding-top:16px;text-align:center;">
      <p style="font-size:10px;color:#9ca3af;margin:0;">
        Relatório semanal automático · KL Control System
      </p>
    </div>
  </div>
</body>
</html>`;

        // Send email
        for (const email of emailAddresses) {
          const resendKey = Deno.env.get('RESEND_API_KEY');
          if (resendKey) {
            const res = await fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${resendKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                from: Deno.env.get('RESEND_FROM') ?? 'KL Control <relatorios@klcontrol.com.br>',
                to: [email],
                subject: `📊 Relatório Semanal: ${project.name}`,
                html: emailHtml,
              }),
            });
            if (!res.ok) {
              console.error(`Resend error for project ${project.id}:`, res.status);
            }
          } else {
            console.log(`[DRY RUN] Would send weekly report for "${project.name}"`);
          }
        }

        results.push({ projectId: project.id, projectName: project.name, emailCount: emailAddresses.length, success: true });
      } catch (err) {
        console.error(`Error processing project ${project.id}:`, err);
        results.push({ projectId: project.id, projectName: project.name, emailCount: 0, success: false });
      }
    }

    return new Response(JSON.stringify({ message: 'Weekly reports processed', results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Weekly report error:', error);
    return new Response(JSON.stringify({ error: 'Internal error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
