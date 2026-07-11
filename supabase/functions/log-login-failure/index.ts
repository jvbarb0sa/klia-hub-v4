// Aggregated login-failure logger. No JWT required (called from the login page,
// pre-authentication). Only accepts a short SHA-1 hash of the email + count —
// never a raw email or password — so the audit trail never stores PII.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.23.8';

const BodySchema = z.object({
  emailHash: z.string().regex(/^[a-f0-9]{6,64}$/, 'invalid emailHash'),
  failureCount: z.number().int().min(1).max(1000),
  windowStart: z.string().datetime(),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'method_not_allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_json' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const parsed = BodySchema.safeParse(payload);
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: parsed.error.flatten().fieldErrors }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  // Extract client IP + UA from request headers (best effort — not user-controlled).
  const fwd = req.headers.get('x-forwarded-for') || '';
  const ip = fwd.split(',')[0].trim() || null;
  const userAgent = req.headers.get('user-agent')?.slice(0, 500) || null;

  const { error } = await supabase.from('login_failure_log').insert({
    email_hash: parsed.data.emailHash,
    failure_count: parsed.data.failureCount,
    window_start: parsed.data.windowStart,
    ip,
    user_agent: userAgent,
  });

  if (error) {
    console.error('[log-login-failure] insert failed', error);
    return new Response(JSON.stringify({ error: 'insert_failed' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});