import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

/**
 * Processes unread high/critical priority notifications and sends email alerts.
 * Called via cron or pg_net trigger.
 * Protected by service-role key check (no user JWT expected).
 */
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    // --- Auth for cron/internal: verify Authorization matches service_role key ---
    const authHeader = req.headers.get("Authorization");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // For cron functions, accept either the service role key or a valid internal user JWT
    const token = authHeader.replace("Bearer ", "");
    let authorized = false;

    if (token === serviceRoleKey) {
      authorized = true;
    } else {
      // Check if caller is an internal user
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
      const callerClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: claimsData, error: claimsError } = await callerClient.auth.getClaims(token);
      if (!claimsError && claimsData?.claims) {
        const adminClient = createClient(supabaseUrl, serviceRoleKey);
        const { data: roleData } = await adminClient
          .from("user_roles")
          .select("role")
          .eq("user_id", claimsData.claims.sub)
          .eq("role", "internal")
          .maybeSingle();
        if (roleData) authorized = true;
      }
    }

    if (!authorized) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Fetch unprocessed high/critical notifications
    const { data: notifications, error } = await supabase
      .from("notifications")
      .select("id, user_id, type, priority, title, body, deep_link, project_id")
      .in("priority", ["high", "critical"])
      .eq("email_sent", false)
      .order("created_at", { ascending: true })
      .limit(50);

    if (error) {
      console.error("Failed to fetch notifications:", error.code);
      return new Response(JSON.stringify({ error: "Failed to fetch notifications" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!notifications || notifications.length === 0) {
      return new Response(JSON.stringify({ processed: 0 }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get user names + emails (via admin API) for notifications
    const userIds = [...new Set(notifications.map((n: any) => n.user_id))];
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", userIds);
    const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));

    const emailMap = new Map<string, string>();
    for (const uid of userIds) {
      const { data: u } = await supabase.auth.admin.getUserById(uid);
      if (u?.user?.email) emailMap.set(uid, u.user.email);
    }

    const resendKey = Deno.env.get("RESEND_API_KEY");
    const APP_URL = "https://kl-portal-da-obra.lovable.app";

    const processedIds: string[] = [];
    for (const notif of notifications) {
      const profile = profileMap.get(notif.user_id) as any;
      const email = emailMap.get(notif.user_id);
      const priorityLabel = notif.priority === "critical" ? "Crítico" : "Alta prioridade";
      const link = notif.deep_link ? `${APP_URL}${notif.deep_link}` : APP_URL;

      if (resendKey && email) {
        const html = `<!doctype html><html><body style="font-family:-apple-system,Segoe UI,Inter,sans-serif;background:#f5f5f5;margin:0;padding:24px;color:#111">
  <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e5e5e5;border-radius:6px;padding:24px">
    <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#b45309;font-weight:600">${priorityLabel}</div>
    <h1 style="font-size:18px;margin:8px 0 12px;line-height:1.3">${escapeHtml(notif.title)}</h1>
    <p style="font-size:14px;line-height:1.5;color:#374151;margin:0 0 20px">${escapeHtml(notif.body || "")}</p>
    <a href="${link}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;font-size:13px;font-weight:500;padding:10px 16px;border-radius:6px">Abrir no KL Control</a>
    <p style="font-size:11px;color:#9ca3af;margin-top:24px">Você recebe este e-mail porque a notificação é de prioridade ${priorityLabel.toLowerCase()}. Ajuste suas preferências no app.</p>
  </div>
</body></html>`;

        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: Deno.env.get("RESEND_FROM") ?? "KL Control <notificacoes@klcontrol.com.br>",
            to: [email],
            subject: `[${priorityLabel}] ${notif.title}`,
            html,
          }),
        });
        if (!res.ok) {
          const t = await res.text();
          console.error(`[NOTIFY-EMAIL] Resend ${res.status}:`, t);
          continue; // do not mark as sent — retry next cycle
        }
      } else {
        console.log(`[NOTIFY-EMAIL][dry] ${notif.priority}: "${notif.title}" → ${profile?.full_name || "unknown"}`);
      }

      processedIds.push(notif.id);
    }

    // Mark as email_sent
    if (processedIds.length > 0) {
      await supabase
        .from("notifications")
        .update({ email_sent: true })
        .in("id", processedIds);
    }

    return new Response(
      JSON.stringify({ processed: processedIds.length }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (e) {
    console.error("notify-email error:", e);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
