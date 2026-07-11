import { describe, it, expect } from 'vitest';
import { matchError, buildSupportMailto, SUPPORT_EMAIL } from './loginErrors';

describe('matchError — suspended / bloqueado', () => {
  it('classifies "User banned" as suspended with admin-contact copy', () => {
    const info = matchError({ message: 'User banned' });
    expect(info.type).toBe('suspended');
    expect(info.title).toMatch(/suspenso/i);
    expect(info.sub).toMatch(/administrador/i);
    expect(info.sub).toMatch(/KL Engenharia/i);
  });

  it('classifies explicit code "user_banned" as suspended', () => {
    const info = matchError({ code: 'user_banned', message: 'anything else' });
    expect(info.type).toBe('suspended');
  });

  it('classifies message variants containing "banned" as suspended', () => {
    expect(matchError({ message: 'account banned until later' }).type).toBe('suspended');
  });

  it('does not confuse suspended with invalid credentials or not confirmed', () => {
    expect(matchError({ message: 'Invalid login credentials' }).type).toBe('credentials');
    expect(matchError({ message: 'Email not confirmed' }).type).toBe('not_confirmed');
    expect(matchError({ message: 'User banned' }).type).toBe('suspended');
  });
});

describe('buildSupportMailto — botão de suporte', () => {
  it('targets the KL support address', () => {
    const href = buildSupportMailto('joao@klengenharia.com.br');
    expect(href.startsWith(`mailto:${SUPPORT_EMAIL}?`)).toBe(true);
  });

  it('includes a subject about blocked access', () => {
    const href = buildSupportMailto('joao@klengenharia.com.br');
    expect(decodeURIComponent(href)).toContain('Acesso bloqueado - KL Control');
  });

  it('embeds the user email in the body', () => {
    const href = buildSupportMailto('joao@klengenharia.com.br');
    expect(decodeURIComponent(href)).toContain('joao@klengenharia.com.br');
  });

  it('falls back to a placeholder when email is empty', () => {
    const href = buildSupportMailto('');
    expect(decodeURIComponent(href)).toContain('(preencha aqui)');
  });
});