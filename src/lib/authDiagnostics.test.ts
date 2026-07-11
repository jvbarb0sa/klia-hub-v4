import { describe, it, expect } from 'vitest';
import { normalizeCode } from './authDiagnostics';

describe('normalizeCode', () => {
  it('returns undefined for null/undefined errors', () => {
    expect(normalizeCode(null)).toBeUndefined();
    expect(normalizeCode(undefined)).toBeUndefined();
  });

  it('returns "unknown" for empty error objects', () => {
    expect(normalizeCode({})).toBe('unknown');
  });

  it('detects invalid credentials from message', () => {
    expect(normalizeCode({ message: 'Invalid login credentials' })).toBe('invalid_credentials');
    expect(normalizeCode({ message: 'AuthApiError: invalid credentials.' })).toBe('invalid_credentials');
  });

  it('detects account not confirmed (activation pending)', () => {
    expect(normalizeCode({ message: 'Email not confirmed' })).toBe('email_not_confirmed');
    expect(normalizeCode({ message: 'user email not confirmed yet' })).toBe('email_not_confirmed');
  });

  it('detects banned/suspended user', () => {
    expect(normalizeCode({ message: 'User banned' })).toBe('user_banned');
    expect(normalizeCode({ message: 'account banned until later' })).toBe('user_banned');
  });

  it('does NOT confuse the three distinct cases', () => {
    const invalid = normalizeCode({ message: 'Invalid login credentials' });
    const notConfirmed = normalizeCode({ message: 'Email not confirmed' });
    const banned = normalizeCode({ message: 'User banned' });
    expect(new Set([invalid, notConfirmed, banned]).size).toBe(3);
  });

  it('prefers explicit err.code over message parsing', () => {
    expect(normalizeCode({ code: 'user_banned', message: 'Invalid login credentials' })).toBe('user_banned');
    expect(normalizeCode({ error_code: 'email_not_confirmed' })).toBe('email_not_confirmed');
  });

  it('detects rate limiting from 429 status', () => {
    expect(normalizeCode({ status: 429, message: 'too many requests' })).toBe('rate_limited');
  });

  it('detects transient network/timeout errors', () => {
    expect(normalizeCode({ message: 'Failed to fetch' })).toBe('network');
    expect(normalizeCode({ message: 'context deadline exceeded' })).toBe('timeout');
  });

  it('detects user_not_found', () => {
    expect(normalizeCode({ message: 'User not found' })).toBe('user_not_found');
  });

  it('falls back to a truncated slug for unknown messages', () => {
    const out = normalizeCode({ message: 'Some weird backend explosion happened here' });
    expect(out).toMatch(/^some_weird_backend/);
    expect(out!.length).toBeLessThanOrEqual(40);
  });
});