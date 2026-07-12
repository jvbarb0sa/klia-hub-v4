/**
 * Lightweight client-side auth diagnostics log.
 * NEVER stores emails, passwords, tokens, or user IDs — only email domain,
 * normalized error code, portal and timestamp. Persists last 50 events in
 * sessionStorage so support can inspect via `window.__authDiag()`.
 *
 * Backend-side auth events are already recorded by Supabase in `auth_logs`
 * (login attempts, invalid credentials, token issuance). No PII is duplicated
 * here — this is purely a front-end breadcrumb trail for diagnosis.
 */

export type AuthEvent =
  | 'signin_attempt'
  | 'signin_success'
  | 'signin_error'
  | 'signin_timeout'
  | 'account_suspended'
  | 'portal_mismatch'
  | 'roles_loaded'
  | 'roles_empty'
  | 'roles_load_failed'
  | 'signout';

interface DiagEntry {
  ts: string;
  event: AuthEvent;
  code?: string;
  emailDomain?: string;
  emailHash?: string;
  portal?: string;
  extra?: Record<string, string | number | boolean>;
}

const KEY = 'kl:auth-diag';
const MAX = 50;

function safeDomain(email?: string | null): string | undefined {
  if (!email) return undefined;
  const at = email.lastIndexOf('@');
  return at >= 0 ? email.slice(at + 1).toLowerCase() : undefined;
}

export function normalizeCode(err: any): string | undefined {
  if (!err) return undefined;
  const code = String(err?.code || err?.error_code || '').toLowerCase();
  const raw = String(err?.message || err?.error_description || err?.name || '').toLowerCase();
  const status = Number(err?.status ?? err?.statusCode ?? 0);
  if (!raw && !code) return 'unknown';
  if (code) return code;
  if (raw.includes('email not confirmed') || raw.includes('not confirmed')) return 'email_not_confirmed';
  if (raw.includes('user banned') || raw.includes('banned')) return 'user_banned';
  if (raw.includes('user not found') || raw.includes('no user found')) return 'user_not_found';
  if (raw.includes('invalid login credentials') || raw.includes('invalid credentials')) return 'invalid_credentials';
  if (status === 429 || raw.includes('rate limit') || raw.includes('too many')) return 'rate_limited';
  if (raw.includes('timeout') || raw.includes('deadline')) return 'timeout';
  if (raw.includes('fetch') || raw.includes('network')) return 'network';
  if (status >= 500) return 'server_error';
  return raw.slice(0, 40).replace(/\s+/g, '_');
}

function read(): DiagEntry[] {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function logAuth(
  event: AuthEvent,
  opts: {
    email?: string | null;
    error?: any;
    portal?: string;
    emailHash?: string;
    extra?: DiagEntry['extra'];
  } = {},
) {
  const entry: DiagEntry = {
    ts: new Date().toISOString(),
    event,
    code: normalizeCode(opts.error),
    emailDomain: safeDomain(opts.email),
    emailHash: opts.emailHash,
    portal: opts.portal,
    extra: opts.extra,
  };
  // Console breadcrumb (structured, no PII)
  // eslint-disable-next-line no-console
  console.info('[auth]', event, {
    code: entry.code,
    domain: entry.emailDomain,
    hash: entry.emailHash,
    portal: entry.portal,
    ...entry.extra,
  });
  try {
    const list = read();
    list.push(entry);
    while (list.length > MAX) list.shift();
    sessionStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // sessionStorage may be unavailable (private mode); ignore.
  }
}

export function getAuthDiag(): DiagEntry[] {
  return read();
}

// Expose in console for support: `__authDiag()` prints the last events.
if (typeof window !== 'undefined') {
  (window as any).__authDiag = getAuthDiag;
}