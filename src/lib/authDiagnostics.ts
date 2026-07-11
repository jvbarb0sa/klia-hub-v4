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
  | 'portal_mismatch'
  | 'roles_loaded'
  | 'roles_empty'
  | 'signout';

interface DiagEntry {
  ts: string;
  event: AuthEvent;
  code?: string;
  emailDomain?: string;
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

function normalizeCode(err: any): string | undefined {
  if (!err) return undefined;
  const raw = String(err?.message || err?.error_description || err?.name || '').toLowerCase();
  if (!raw) return 'unknown';
  if (raw.includes('invalid login credentials')) return 'invalid_credentials';
  if (raw.includes('email not confirmed')) return 'email_not_confirmed';
  if (raw.includes('user banned')) return 'user_banned';
  if (raw.includes('timeout') || raw.includes('deadline')) return 'timeout';
  if (raw.includes('fetch') || raw.includes('network')) return 'network';
  if (raw.includes('rate')) return 'rate_limited';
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
  opts: { email?: string | null; error?: any; portal?: string; extra?: DiagEntry['extra'] } = {},
) {
  const entry: DiagEntry = {
    ts: new Date().toISOString(),
    event,
    code: normalizeCode(opts.error),
    emailDomain: safeDomain(opts.email),
    portal: opts.portal,
    extra: opts.extra,
  };
  // Console breadcrumb (structured, no PII)
  // eslint-disable-next-line no-console
  console.info('[auth]', event, {
    code: entry.code,
    domain: entry.emailDomain,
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