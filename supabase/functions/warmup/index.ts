import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const CRITICAL_FUNCTIONS = [
  "mcp",
  "notify-email",
  "daily-operations-digest",
  "send-weekly-reports",
  "ai-analytics",
  "detect-client-silence",
];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !anonKey) {
    return new Response(JSON.stringify({ error: "Missing Supabase env vars" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const results = await Promise.allSettled(
    CRITICAL_FUNCTIONS.map(async (fnName) => {
      const startTime = performance.now();
      const url = `${supabaseUrl}/functions/v1/${fnName}`;
      try {
        const res = await fetch(url, {
          method: "HEAD",
          headers: {
            "Authorization": `Bearer ${anonKey}`,
            "x-warmup": "true",
          },
        });
        const duration = Math.round(performance.now() - startTime);
        return { fn: fnName, status: res.status, durationMs: duration };
      } catch (err) {
        const duration = Math.round(performance.now() - startTime);
        return { fn: fnName, status: "error", error: String(err), durationMs: duration };
      }
    })
  );

  const summary = results.map((r) => r.status === "fulfilled" ? r.value : r.reason);

  return new Response(JSON.stringify({ status: "ok", warmedCount: CRITICAL_FUNCTIONS.length, summary }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
