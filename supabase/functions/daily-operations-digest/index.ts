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

function brl(n: number): string {
  return (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Get today/tomorrow boundaries in Brasília timezone (UTC-3, no DST). */
function brtDates() {
  const now = new Date();
  // Brasília = UTC-3 (sem horário de verão desde 2019)
  const brtNow = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  const y = brtNow.getUTCFullYear();
  const m = brtNow.getUTCMonth();
  const d = brtNow.getUTCDate();
  const todayStartUTC = new Date(Date.UTC(y, m, d, 3, 0, 0)); // 00:00 BRT = 03:00 UTC
  const tomorrowStartUTC = new Date(Date.UTC(y, m, d + 1, 3, 0, 0));
  const dayAfterUTC = new Date(Date.UTC(y, m, d + 2, 3, 0, 0));
  const isoDate = (date: Date) => {
    const yy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(date.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  };
  return {
    today: isoDate(brtNow),
    tomorrow: isoDate(new Date(brtNow.getTime() + 24 * 60 * 60 * 1000)),
    todayStartUTC: todayStartUTC.toISOString(),
    tomorrowStartUTC: tomorrowStartUTC.toISOString(),
    dayAfterUTC: dayAfterUTC.toISOString(),
    humanDate: brtNow.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const resendKey = Deno.env.get('RESEND_API_KEY');

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = authHeader.replace('Bearer ', '');

    let authorized = false;
    let triggeredBy: 'cron' | 'manual' = 'cron';
    let manualRecipient: string | null = null;

    if (token === serviceRoleKey) {
      authorized = true;
    } else {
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
        if (roleData) {
          authorized = true;
          triggeredBy = 'manual';
          // For manual triggers, send only to the caller's email
          const { data: userData } = await adminClient.auth.admin.getUserById(claimsData.claims.sub);
          manualRecipient = userData?.user?.email ?? null;
        }
      }
    }

    if (!authorized) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Check global enabled flag (skip for manual = always allow test send)
    if (triggeredBy === 'cron') {
      const { data: config } = await supabase.from('daily_digest_config').select('enabled').eq('id', 1).maybeSingle();
      if (!config?.enabled) {
        return new Response(JSON.stringify({ skipped: true, reason: 'disabled' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const dates = brtDates();

    // === Collect data ===

    // "Feito hoje" signals
    const [paymentsToday, approvalsRespondedToday, updatesToday, documentsToday] = await Promise.all([
      supabase.from('payments')
        .select('id, amount, project_id, projects(name)')
        .gte('created_at', dates.todayStartUTC)
        .lt('created_at', dates.tomorrowStartUTC),
      supabase.from('approvals')
        .select('id, title, status, project_id, projects(name)')
        .gte('responded_at', dates.todayStartUTC)
        .lt('responded_at', dates.tomorrowStartUTC),
      supabase.from('updates')
        .select('id, title, project_id, projects(name)')
        .gte('created_at', dates.todayStartUTC)
        .lt('created_at', dates.tomorrowStartUTC),
      supabase.from('documents')
        .select('id, name, project_id, projects(name)')
        .eq('uploaded_at', dates.today),
    ]);

    // "Para amanhã" signals
    const [stagesTomorrow, installmentsTomorrow, approvalsPending] = await Promise.all([
      supabase.from('stages')
        .select('id, name, project_id, end_date, projects(name)')
        .eq('end_date', dates.tomorrow)
        .neq('status', 'completed'),
      supabase.from('installments')
        .select('id, description, amount, due_date, project_id, projects(name)')
        .eq('due_date', dates.tomorrow)
        .neq('status', 'paid'),
      supabase.from('approvals')
        .select('id, title, project_id, projects(name)')
        .eq('status', 'pending'),
    ]);

    // "Alertas críticos"
    const [projectsRisk, stagesBlocked, stagesOverdue, installmentsOverdue] = await Promise.all([
      supabase.from('projects')
        .select('id, name, status')
        .in('status', ['risk', 'lost']),
      supabase.from('stages')
        .select('id, name, project_id, projects(name)')
        .eq('status', 'blocked'),
      supabase.from('stages')
        .select('id, name, end_date, project_id, projects(name)')
        .lt('end_date', dates.today)
        .neq('status', 'completed'),
      supabase.from('installments')
        .select('id, description, amount, due_date, project_id, projects(name)')
        .eq('status', 'overdue'),
    ]);

    // KPIs
    const [projectsActive] = await Promise.all([
      supabase.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    ]);

    const sumPaid = (paymentsToday.data || []).reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
    const sumDueTomorrow = (installmentsTomorrow.data || []).reduce((s: number, i: any) => s + Number(i.amount || 0), 0);

    const summary = {
      date: dates.today,
      done_today: {
        payments: paymentsToday.data?.length || 0,
        approvals_responded: approvalsRespondedToday.data?.length || 0,
        updates: updatesToday.data?.length || 0,
        documents: documentsToday.data?.length || 0,
        sum_paid: sumPaid,
      },
      tomorrow: {
        stages: stagesTomorrow.data?.length || 0,
        installments: installmentsTomorrow.data?.length || 0,
        approvals_pending: approvalsPending.data?.length || 0,
        sum_due: sumDueTomorrow,
      },
      alerts: {
        projects_risk: projectsRisk.data?.length || 0,
        stages_blocked: stagesBlocked.data?.length || 0,
        stages_overdue: stagesOverdue.data?.length || 0,
        installments_overdue: installmentsOverdue.data?.length || 0,
      },
      kpis: {
        active_projects: projectsActive.count || 0,
      },
    };

    // === Build email HTML ===
    const renderList = (items: { label: string; meta?: string }[], emptyMsg: string) => {
      if (items.length === 0) {
        return `<p style="font-size:12px;color:#9ca3af;font-style:italic;margin:0;">${emptyMsg}</p>`;
      }
      return items.map(i => `
        <div style="padding:6px 0;border-bottom:1px solid #f3f4f6;">
          <p style="font-size:13px;color:#1f2937;margin:0;font-weight:500;">${escapeHtml(i.label)}</p>
          ${i.meta ? `<p style="font-size:11px;color:#6b7280;margin:2px 0 0;">${escapeHtml(i.meta)}</p>` : ''}
        </div>
      `).join('');
    };

    const doneItems: { label: string; meta?: string }[] = [];
    (paymentsToday.data || []).slice(0, 8).forEach((p: any) => doneItems.push({
      label: `Pagamento ${brl(Number(p.amount))} registrado`,
      meta: p.projects?.name,
    }));
    (approvalsRespondedToday.data || []).slice(0, 6).forEach((a: any) => doneItems.push({
      label: `Aprovação respondida: ${a.title} (${a.status})`,
      meta: a.projects?.name,
    }));
    (updatesToday.data || []).slice(0, 6).forEach((u: any) => doneItems.push({
      label: `Atualização postada: ${u.title}`,
      meta: u.projects?.name,
    }));
    (documentsToday.data || []).slice(0, 6).forEach((d: any) => doneItems.push({
      label: `Documento enviado: ${d.name}`,
      meta: d.projects?.name,
    }));

    const tomorrowItems: { label: string; meta?: string }[] = [];
    (stagesTomorrow.data || []).slice(0, 8).forEach((s: any) => tomorrowItems.push({
      label: `Etapa com prazo amanhã: ${s.name}`,
      meta: s.projects?.name,
    }));
    (installmentsTomorrow.data || []).slice(0, 8).forEach((i: any) => tomorrowItems.push({
      label: `${i.description} — ${brl(Number(i.amount))}`,
      meta: i.projects?.name,
    }));
    if ((approvalsPending.data || []).length > 0) {
      tomorrowItems.push({
        label: `${approvalsPending.data!.length} aprovação(ões) ainda pendente(s)`,
      });
    }

    const alertItems: { label: string; meta?: string }[] = [];
    (projectsRisk.data || []).slice(0, 6).forEach((p: any) => alertItems.push({
      label: `Projeto em ${p.status === 'risk' ? 'risco' : 'perdido'}: ${p.name}`,
    }));
    (stagesBlocked.data || []).slice(0, 6).forEach((s: any) => alertItems.push({
      label: `Etapa bloqueada: ${s.name}`,
      meta: s.projects?.name,
    }));
    (stagesOverdue.data || []).slice(0, 6).forEach((s: any) => alertItems.push({
      label: `Etapa atrasada: ${s.name} (prazo ${s.end_date})`,
      meta: s.projects?.name,
    }));
    (installmentsOverdue.data || []).slice(0, 6).forEach((i: any) => alertItems.push({
      label: `Parcela vencida: ${i.description} — ${brl(Number(i.amount))}`,
      meta: i.projects?.name,
    }));

    const appUrl = 'https://klia-hub-v4.lovable.app/internal/dashboard';

    const emailHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:640px;margin:0 auto;padding:20px;color:#1f2937;background:#f9fafb;">
  <div style="background:#fff;border:1px solid #e5e7eb;border-radius:6px;padding:28px 24px;">
    <div style="border-bottom:2px solid #e8472a;padding-bottom:14px;margin-bottom:20px;">
      <p style="font-size:11px;color:#e8472a;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;margin:0 0 4px;">Resumo Operacional · KL Control</p>
      <h1 style="font-size:20px;font-weight:700;color:#111;margin:0;text-transform:capitalize;">${escapeHtml(dates.humanDate)}</h1>
    </div>

    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:24px;">
      <div style="padding:12px;background:#f9fafb;border-radius:6px;text-align:center;">
        <p style="font-size:10px;color:#6b7280;margin:0;text-transform:uppercase;font-weight:600;">Ativos</p>
        <p style="font-size:20px;font-weight:700;color:#111;margin:4px 0 0;font-family:'SF Mono',Menlo,monospace;">${summary.kpis.active_projects}</p>
      </div>
      <div style="padding:12px;background:#f9fafb;border-radius:6px;text-align:center;">
        <p style="font-size:10px;color:#6b7280;margin:0;text-transform:uppercase;font-weight:600;">Recebido</p>
        <p style="font-size:14px;font-weight:700;color:#16a34a;margin:4px 0 0;">${brl(sumPaid)}</p>
      </div>
      <div style="padding:12px;background:#f9fafb;border-radius:6px;text-align:center;">
        <p style="font-size:10px;color:#6b7280;margin:0;text-transform:uppercase;font-weight:600;">A receber amanhã</p>
        <p style="font-size:14px;font-weight:700;color:#e8472a;margin:4px 0 0;">${brl(sumDueTomorrow)}</p>
      </div>
      <div style="padding:12px;background:#f9fafb;border-radius:6px;text-align:center;">
        <p style="font-size:10px;color:#6b7280;margin:0;text-transform:uppercase;font-weight:600;">Alertas</p>
        <p style="font-size:20px;font-weight:700;color:${alertItems.length > 0 ? '#e8472a' : '#9ca3af'};margin:4px 0 0;font-family:'SF Mono',Menlo,monospace;">${alertItems.length}</p>
      </div>
    </div>

    <h2 style="font-size:13px;font-weight:700;color:#111;margin:0 0 10px;border-bottom:1px solid #e5e7eb;padding-bottom:6px;text-transform:uppercase;letter-spacing:0.5px;">Feito hoje</h2>
    <div style="margin-bottom:22px;">${renderList(doneItems, 'Nenhuma atividade registrada hoje.')}</div>

    <h2 style="font-size:13px;font-weight:700;color:#111;margin:0 0 10px;border-bottom:1px solid #e5e7eb;padding-bottom:6px;text-transform:uppercase;letter-spacing:0.5px;">Para amanhã</h2>
    <div style="margin-bottom:22px;">${renderList(tomorrowItems, 'Nada com prazo amanhã.')}</div>

    ${alertItems.length > 0 ? `
    <h2 style="font-size:13px;font-weight:700;color:#e8472a;margin:0 0 10px;border-bottom:1px solid #fee2e2;padding-bottom:6px;text-transform:uppercase;letter-spacing:0.5px;">Atenção necessária</h2>
    <div style="margin-bottom:22px;">${renderList(alertItems, '')}</div>
    ` : ''}

    <div style="text-align:center;margin:24px 0 8px;">
      <a href="${appUrl}" style="display:inline-block;background:#e8472a;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-size:13px;font-weight:600;">Abrir KL Hub</a>
    </div>

    <div style="border-top:1px solid #e5e7eb;padding-top:14px;margin-top:24px;text-align:center;">
      <p style="font-size:10px;color:#9ca3af;margin:0;">Resumo diário automático · 18h · KL Control System</p>
      ${triggeredBy === 'manual' ? '<p style="font-size:10px;color:#9ca3af;margin:4px 0 0;">⚡ Disparo manual (teste)</p>' : ''}
    </div>
  </div>
</body></html>`;

    const subject = `🟠 Resumo de hoje · ${summary.done_today.payments + summary.done_today.approvals_responded + summary.done_today.updates + summary.done_today.documents} ações · ${alertItems.length} alertas`;

    // === Pick recipients ===
    let recipients: string[];
    if (triggeredBy === 'manual' && manualRecipient) {
      recipients = [manualRecipient];
    } else {
      const { data: recips } = await supabase
        .from('daily_digest_recipients')
        .select('email')
        .eq('active', true);
      recipients = (recips || []).map(r => r.email);
    }

    if (recipients.length === 0) {
      return new Response(JSON.stringify({ skipped: true, reason: 'no_recipients', summary }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // === Send ===
    const results: { email: string; status: string; error?: string }[] = [];
    for (const email of recipients) {
      // Idempotency check (only for cron — manual always sends)
      if (triggeredBy === 'cron') {
        const { data: existing } = await supabase
          .from('daily_digest_log')
          .select('id')
          .eq('digest_date', dates.today)
          .eq('recipient_email', email)
          .eq('triggered_by', 'cron')
          .eq('status', 'sent')
          .maybeSingle();
        if (existing) {
          results.push({ email, status: 'skipped_already_sent' });
          continue;
        }
      }

      let status = 'sent';
      let errorMsg: string | null = null;

      if (!resendKey) {
        status = 'dry_run';
        console.log(`[DRY RUN] Would send digest to ${email}`);
      } else {
        try {
          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              from: Deno.env.get('RESEND_FROM') ?? 'KL Control <relatorios@klcontrol.com.br>',
              to: [email],
              subject,
              html: emailHtml,
            }),
          });
          if (!res.ok) {
            status = 'failed';
            errorMsg = `Resend ${res.status}: ${await res.text()}`;
          }
        } catch (e) {
          status = 'failed';
          errorMsg = String(e);
        }
      }

      await supabase.from('daily_digest_log').insert({
        digest_date: dates.today,
        recipient_email: email,
        status,
        error_message: errorMsg,
        summary,
        triggered_by: triggeredBy,
      });

      results.push({ email, status, ...(errorMsg ? { error: errorMsg } : {}) });
    }

    return new Response(JSON.stringify({ ok: true, date: dates.today, recipients: results.length, results, summary }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('daily-operations-digest error', e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});