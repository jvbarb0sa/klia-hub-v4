import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);
const SAFE_RETRY_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getMethod(input: RequestInfo | URL, init?: RequestInit): string {
  if (init?.method) return init.method.toUpperCase();
  if (input instanceof Request) return input.method.toUpperCase();
  return 'GET';
}

function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;

  const seconds = Number(value);
  if (Number.isFinite(seconds)) return seconds * 1000;

  const date = Date.parse(value);
  if (Number.isFinite(date)) return Math.max(0, date - Date.now());

  return null;
}

function getBackoffMs(attempt: number, retryAfterMs?: number | null): number {
  if (retryAfterMs != null) return Math.min(retryAfterMs, 3000);

  const base = 250;
  const exponential = base * 2 ** attempt;
  const jitter = Math.floor(Math.random() * 150);

  return Math.min(exponential + jitter, 1500);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(resolve, ms);

    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timeout);
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });
}

export async function resilientFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const method = getMethod(input, init);
  const canRetry = SAFE_RETRY_METHODS.has(method);

  // 1 tentativa original + 2 retries = 3 tentativas no total.
  const maxRetries = canRetry ? 2 : 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(input, init);

      if (!RETRYABLE_STATUS.has(response.status) || attempt === maxRetries) {
        return response;
      }

      const retryAfterMs = parseRetryAfter(response.headers.get('retry-after'));
      await sleep(getBackoffMs(attempt, retryAfterMs), init?.signal);
    } catch (error) {
      if (attempt === maxRetries) throw error;
      await sleep(getBackoffMs(attempt), init?.signal);
    }
  }

  return fetch(input, init);
}

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
  global: {
    fetch: resilientFetch,
  }
});