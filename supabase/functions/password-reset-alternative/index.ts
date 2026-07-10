import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.23.8/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Resposta sempre neutra ao cliente para não revelar se o e-mail existe.
// O motivo real de qualquer falha vai para os logs da função (console.*), que só
// o operador vê no dashboard do Supabase — nunca para o cliente anônimo.
const NEUTRAL_RESPONSE = {
  success: true,
  message: "Se o e-mail informado estiver cadastrado, o link foi enviado para o e-mail alternativo.",
};

const bodySchema = z.object({
  registeredEmail: z.string().email().max(255),
  alternativeEmail: z.string().email().max(255),
});

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Correlaciona todos os logs de uma mesma tentativa.
  const reqId = crypto.randomUUID().slice(0, 8);
  const log = (msg: string, extra?: unknown) =>
    console.log(`[pwd-reset-alt ${reqId}] ${msg}`, extra ?? "");

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parseResult = bodySchema.safeParse(rawBody);
    if (!parseResult.success) {
      return new Response(JSON.stringify({ error: "Invalid input", details: parseResult.error.flatten() }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { registeredEmail, alternativeEmail } = parseResult.data;

    if (registeredEmail.toLowerCase() === alternativeEmail.toLowerCase()) {
      return new Response(JSON.stringify({ error: "Os e-mails devem ser diferentes." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const appUrl = Deno.env.get("APP_URL") ?? "https://app.kliahub.com.br";
    // Remetente configurável: aponte para um domínio VERIFICADO no Resend.
    // O default é mantido, mas o certo é setar RESEND_FROM no ambiente da função.
    const from = Deno.env.get("RESEND_FROM") ?? "KLIA HUB <notificacoes@klcontrol.com.br>";

    // Falha de configuração: sem isto, nenhum e-mail sai. Loga alto e para.
    if (!resendKey) {
      console.error(`[pwd-reset-alt ${reqId}] FALHA DE CONFIG: RESEND_API_KEY ausente — nenhum e-mail é enviado.`);
      return new Response(JSON.stringify(NEUTRAL_RESPONSE), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: { users } } = await adminClient.auth.admin.listUsers({ perPage: 1000 });
    const user = users?.find((u) => u.email?.toLowerCase() === registeredEmail.toLowerCase());

    if (!user) {
      log("e-mail cadastrado não encontrado — resposta neutra");
      return new Response(JSON.stringify(NEUTRAL_RESPONSE), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: roleData } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "internal")
      .maybeSingle();

    if (!roleData) {
      log("usuário não é interno — recuperação por e-mail alternativo é só do portal interno");
      return new Response(JSON.stringify(NEUTRAL_RESPONSE), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: linkData, error: linkError } = await adminClient.auth.admin.generateLink({
      type: "recovery",
      email: registeredEmail,
      options: {
        redirectTo: `${appUrl}/reset-password`,
      },
    });

    if (linkError || !linkData?.properties?.action_link) {
      console.error(`[pwd-reset-alt ${reqId}] generateLink falhou:`, linkError?.message ?? "sem action_link");
      return new Response(JSON.stringify(NEUTRAL_RESPONSE), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const resetLink = linkData.properties.action_link;

    const html = `<!doctype html><html><body style="font-family:-apple-system,Segoe UI,Inter,sans-serif;background:#f5f5f5;margin:0;padding:24px;color:#111">
  <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e5e5e5;border-radius:6px;padding:32px">
    <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#e8472a;font-weight:600;margin-bottom:8px">KLIA HUB — Acesso Interno</div>
    <h1 style="font-size:20px;margin:0 0 12px;line-height:1.3;color:#111">Recuperação de acesso</h1>
    <p style="font-size:14px;line-height:1.6;color:#374151;margin:0 0 8px">
      Você solicitou a recuperação de acesso para a conta cadastrada com o e-mail:
    </p>
    <p style="font-size:14px;font-weight:600;color:#111;margin:0 0 20px;background:#f9fafb;padding:10px 14px;border-radius:4px;border:1px solid #e5e7eb">${escapeHtml(registeredEmail)}</p>
    <p style="font-size:14px;line-height:1.6;color:#374151;margin:0 0 24px">
      Clique no botão abaixo para criar uma nova senha. Este link é válido por <strong>1 hora</strong>.
    </p>
    <a href="${resetLink}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 20px;border-radius:6px">Criar nova senha</a>
    <p style="font-size:12px;color:#9ca3af;margin-top:28px;line-height:1.5">
      Após redefinir a senha, você continuará fazendo login com o e-mail <strong>${escapeHtml(registeredEmail)}</strong>.<br>
      Se você não solicitou essa alteração, ignore este e-mail.
    </p>
    <hr style="border:none;border-top:1px solid #f3f4f6;margin:24px 0">
    <p style="font-size:11px;color:#d1d5db;margin:0">KLIA HUB · KL Engenharia</p>
  </div>
</body></html>`;

    // Aqui estava o bug: a resposta do Resend era descartada. Agora conferimos.
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [alternativeEmail],
        subject: "Recuperação de acesso — KLIA HUB",
        html,
      }),
    });

    if (!resendRes.ok) {
      // 403 = domínio do "from" não verificado no Resend (causa mais comum).
      // 401 = RESEND_API_KEY inválida. 422 = payload inválido.
      const errBody = await resendRes.text().catch(() => "");
      console.error(
        `[pwd-reset-alt ${reqId}] RESEND FALHOU status=${resendRes.status} from="${from}" body=${errBody}`,
      );
    } else {
      log(`e-mail enviado ao alternativo via Resend (from="${from}")`);
    }

    return new Response(JSON.stringify(NEUTRAL_RESPONSE), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error(`[pwd-reset-alt ${reqId}] erro inesperado:`, err);
    return new Response(JSON.stringify(NEUTRAL_RESPONSE), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
