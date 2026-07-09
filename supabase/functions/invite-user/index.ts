import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.23.8/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const inviteSchema = z.object({
  email: z.string().email().max(255),
  fullName: z.string().max(255).optional().default(""),
  title: z.string().max(255).optional().default(""),
  phone: z.string().max(50).optional().default(""),
  accountType: z.enum(["client", "internal"]).optional().default("client"),
  // Obrigatório apenas para accountType "client" — validado abaixo, não aqui,
  // porque o zod não tem acesso condicional simples entre campos de union.
  clientId: z.string().max(100).optional().default(""),
  projectIds: z.array(z.string().max(100)).max(50).optional().default([]),
  portalRole: z.enum(["contato_principal", "acompanhante", "aprovador", "observador"]).optional().default("acompanhante"),
  internalAccessLevel: z.enum(["admin", "engineer", "viewer"]).optional().default("engineer"),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    // Verify caller is authenticated
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify caller via getClaims
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await callerClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const callerId = claimsData.claims.sub;

    // Check caller is internal
    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: roleData } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", callerId)
      .eq("role", "internal")
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Forbidden: internal role required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate input with Zod
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const parseResult = inviteSchema.safeParse(rawBody);
    if (!parseResult.success) {
      return new Response(JSON.stringify({ error: "Invalid input", details: parseResult.error.flatten() }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { email, fullName, title, phone, accountType, clientId, projectIds, portalRole, internalAccessLevel } = parseResult.data;

    if (accountType === "client") {
      if (!clientId) {
        return new Response(JSON.stringify({ error: "Invalid input", details: "clientId is required for client accounts" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      // Verify the clientId actually exists
      const { data: clientExists } = await adminClient
        .from("clients")
        .select("id")
        .eq("id", clientId)
        .maybeSingle();

      if (!clientExists) {
        return new Response(JSON.stringify({ error: "Client not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // 1) Create or invite the user via admin API
    const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
      data: accountType === "internal"
        ? {
            full_name: fullName,
            title: title,
            phone: phone,
            account_type: "internal",
          }
        : {
            full_name: fullName,
            title: title,
            phone: phone,
            account_type: "client",
            portal_role: portalRole,
            client_id: clientId,
            project_ids: projectIds,
          },
      redirectTo: `${supabaseUrl.replace('.supabase.co', '.lovable.app')}/activate`,
    });

    if (inviteError) {
      // If user already exists, just link them
      if (inviteError.message?.includes("already been registered") || inviteError.message?.includes("already exists")) {
        const { data: { users: existingUsers } } = await adminClient.auth.admin.listUsers();
        const existingUser = existingUsers?.find((u: any) => u.email === email);

        if (existingUser) {
          if (accountType === "internal") {
            await adminClient.from("user_roles").upsert(
              { user_id: existingUser.id, role: "internal", internal_access_level: internalAccessLevel },
              { onConflict: "user_id,role" }
            );
          } else {
            await adminClient.from("user_roles").upsert(
              { user_id: existingUser.id, role: "client" },
              { onConflict: "user_id,role" }
            );
            await adminClient.from("client_users").upsert(
              { user_id: existingUser.id, client_id: clientId },
              { onConflict: "user_id,client_id" }
            );
          }

          return new Response(JSON.stringify({
            success: true,
            userId: existingUser.id,
            message: accountType === "internal" ? "User already exists, granted internal access" : "User already exists, linked to client",
          }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      return new Response(JSON.stringify({ error: "Failed to invite user" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const newUserId = inviteData.user.id;

    if (accountType === "internal") {
      // Equipe interna: sem empresa/obra, só o papel interno com nível de acesso granular.
      // A trigger handle_new_user() sempre insere role='client' por padrão (proteção
      // anti-escalação via metadata) — removemos essa linha e gravamos 'internal' explicitamente.
      await adminClient.from("user_roles").delete().eq("user_id", newUserId).eq("role", "client");
      await adminClient.from("user_roles").upsert(
        { user_id: newUserId, role: "internal", internal_access_level: internalAccessLevel },
        { onConflict: "user_id,role" }
      );

      return new Response(JSON.stringify({
        success: true,
        userId: newUserId,
        message: "Internal user invited",
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2) Insert into client_users
    const { error: linkError } = await adminClient
      .from("client_users")
      .insert({ user_id: newUserId, client_id: clientId });

    if (linkError && !linkError.message?.includes("duplicate")) {
      console.error("Error linking client_user:", linkError.code);
    }

    // 3) Ensure 'client' role is assigned
    await adminClient.from("user_roles").upsert(
      { user_id: newUserId, role: "client" },
      { onConflict: "user_id,role" }
    );

    return new Response(JSON.stringify({
      success: true,
      userId: newUserId,
      message: "User invited and linked to client",
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("invite-user error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
