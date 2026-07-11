import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (_req) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    
    // Create client
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Login as Batman
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'batman@kliahub.com.br',
      password: 'DeusMode2026!'
    });

    if (authError) throw authError;

    const user = authData.user;
    if (!user) throw new Error("No user returned");

    // Fetch as if we are the frontend
    const [
      { data: roleData, error: roleErr },
      { data: profileData, error: profErr },
      { data: clientLinks, error: clientErr },
    ] = await Promise.all([
      supabase.from('user_roles').select('role').eq('user_id', user.id),
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('client_users').select('client_id').eq('user_id', user.id),
    ]);

    return new Response(JSON.stringify({ 
      roleData, roleErr, 
      profileData, profErr, 
      clientLinks, clientErr 
    }), { headers: { "Content-Type": "application/json" } });

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
});
