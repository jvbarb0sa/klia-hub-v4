import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "https://deno.land/x/postgresjs@v3.4.4/mod.js";

Deno.serve(async (_req) => {
  try {
    const dbUrl = Deno.env.get("SUPABASE_DB_URL")!;
    const sql = postgres(dbUrl, { ssl: "prefer" });

    await sql.unsafe(`
      -- Create a dummy client if none exists
      INSERT INTO public.clients (id, name, company, email)
      VALUES ('c0000000-0000-0000-0000-000000000000', 'Cliente Teste (Modo Deus)', 'Modo Deus Corp', 'batman@kliahub.com.br')
      ON CONFLICT (id) DO NOTHING;

      -- Get Batman user
      DO $$
      DECLARE
        batman_id UUID;
      BEGIN
        SELECT id INTO batman_id FROM auth.users WHERE email = 'batman@kliahub.com.br' LIMIT 1;
        IF batman_id IS NOT NULL THEN
          -- Link Batman to the dummy client
          INSERT INTO public.client_users (client_id, user_id, portal_role)
          VALUES ('c0000000-0000-0000-0000-000000000000', batman_id, 'contato_principal')
          ON CONFLICT (client_id, user_id) DO NOTHING;
        END IF;
      END $$;
    `);

    return new Response(JSON.stringify({ success: true, message: "Batman linked to client successfully" }), { headers: { "Content-Type": "application/json" } });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
});
