/**
 * Client-side tracker for repeated failed logins per email.
 * Purely a UX guardrail — the real security boundary lives at Supabase
 * (backend enforces its own rate limits). We never store passwords, tokens,
 * or full emails in cleartext: the key is a short SHA-1 hash of the
 * lowercased email so the same account maps to the same bucket without the
 * address itself being persisted.
 */

const KEY = 'kl:login-fails';
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const ALERT_THRESHOLD = 3;   // 3 consecutive fails inside the window

type Store = Record<string, number[]>;

async function hashEmail(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  try {
    const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(normalized));
    return Array.from(new Uint8Array(buf)).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    // Fallback for non-secure contexts
    let h = 0;
    for (let i = 0; i < normalized.length; i++) h = ((h << 5) - h + normalized.charCodeAt(i)) | 0;
    return Math.abs(h).toString(16);
  }
}

function read(): Store {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
function write(store: Store) {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* ignore */ }
}
function prune(list: number[]): number[] {
  const cutoff = Date.now() - WINDOW_MS;
  return list.filter(t => t >= cutoff);
}

/** Record a failed attempt and return the recent-failure count within the window. */
export async function recordFailure(email: string): Promise<number> {
  const key = await hashEmail(email);
  const store = read();
  const list = prune(store[key] || []);
  list.push(Date.now());
  store[key] = list;
  write(store);
  return list.length;
}

/** Public getter for the (non-reversible) email hash used as the audit key. */
export function emailHash(email: string): Promise<string> {
  return hashEmail(email);
}

/** Exported for the aggregated backend report. */
export function getWindowMs(): number {
  return WINDOW_MS;
}

/** Clear failure history for this email (call on successful login). */
export async function clearFailures(email: string): Promise<void> {
  const key = await hashEmail(email);
  const store = read();
  if (store[key]) {
    delete store[key];
    write(store);
  }
}

/** Peek current failure count without recording a new one. */
export async function getFailureCount(email: string): Promise<number> {
  const key = await hashEmail(email);
  const store = read();
  return prune(store[key] || []).length;
}