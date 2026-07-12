import { LEGAL } from '@/config/legal';

export type ErrorType = 'credentials' | 'not_found' | 'not_confirmed' | 'suspended' | 'transient' | 'generic' | null;

export interface ErrorInfo {
  title: string;
  sub: string;
  type: ErrorType;
}

const ERROR_RULES: Array<{ match: (msg: string, code: string, status: number) => boolean; value: ErrorInfo }> = [
  {
    match: (m, c) => c === 'email_not_confirmed' || m.includes('email not confirmed') || m.includes('not confirmed'),
    value: {
      title: 'Seu acesso ainda não foi ativado',
      sub: 'Enviamos um convite por e-mail. Verifique sua caixa de entrada e o spam, ou reenvie o convite abaixo.',
      type: 'not_confirmed',
    },
  },
  {
    match: (m, c) => c === 'user_banned' || m.includes('user banned') || m.includes('banned'),
    value: {
      title: 'Seu acesso está temporariamente suspenso',
      sub: 'Sua conta foi bloqueada por um administrador. Entre em contato com a equipe da KL Engenharia informando seu e-mail cadastrado para verificar o motivo e solicitar a reativação.',
      type: 'suspended',
    },
  },
  {
    match: (m, c) => c === 'user_not_found' || m.includes('user not found') || m.includes('no user found'),
    value: {
      title: 'Conta não encontrada',
      sub: 'Não existe cadastro com este e-mail neste ambiente. Confirme se digitou o e-mail correto ou peça a um administrador para criar seu acesso.',
      type: 'not_found',
    },
  },
  {
    match: (m, c, s) => c === 'over_request_rate_limit' || c === 'over_email_send_rate_limit' || s === 429 || m.includes('rate limit') || m.includes('too many'),
    value: {
      title: 'Muitas tentativas em pouco tempo',
      sub: 'Aguarde alguns minutos antes de tentar novamente para proteger sua conta.',
      type: 'transient',
    },
  },
  {
    match: (m, c) => c === 'invalid_credentials' || m.includes('invalid login credentials') || m.includes('invalid credentials'),
    value: {
      title: 'E-mail ou senha incorretos',
      sub: 'Confirme se digitou o e-mail cadastrado (não um alternativo) e se está no ambiente correto. Se esqueceu a senha, use Recuperar acesso abaixo.',
      type: 'credentials',
    },
  },
];

export function isTransientError(err: any): boolean {
  const msg = String(err?.message || err?.error_description || '').toLowerCase();
  const status = err?.status ?? err?.statusCode ?? 0;
  if ([500, 502, 503, 504, 522, 524].includes(status)) return true;
  if (msg.includes('fetch') || msg.includes('network') || msg.includes('timeout') ||
      msg.includes('failed to fetch') || msg.includes('load failed') ||
      msg.includes('database error') || msg.includes('context deadline')) return true;
  return false;
}

export function matchError(err: any): ErrorInfo {
  const rawMsg = String(err?.message || err?.error_description || '');
  const msg = rawMsg.toLowerCase();
  const code = String(err?.code || err?.error_code || '').toLowerCase();
  const status = Number(err?.status ?? err?.statusCode ?? 0);

  for (const rule of ERROR_RULES) {
    if (rule.match(msg, code, status)) return rule.value;
  }

  if (isTransientError(err)) {
    return {
      title: 'Serviço temporariamente indisponível',
      sub: 'Tente novamente em instantes. Se o problema persistir, recarregue a página.',
      type: 'transient',
    };
  }

  if (!rawMsg || rawMsg === '{}' || rawMsg === 'undefined') {
    return {
      title: 'Não foi possível validar seu acesso',
      sub: 'Tente novamente. Se o problema continuar, recarregue a página.',
      type: 'transient',
    };
  }

  return { title: rawMsg, sub: 'Tente novamente ou entre em contato com a equipe.', type: 'generic' };
}

export const SUPPORT_EMAIL = LEGAL.supportEmail;

/** Build the mailto: URL used by the suspended-account support button. */
export function buildSupportMailto(email: string): string {
  const subject = encodeURIComponent(`Acesso bloqueado - ${LEGAL.appName}`);
  const body = encodeURIComponent(
    `Olá, meu acesso ao ${LEGAL.appName} aparece como bloqueado.\n\n` +
    'E-mail cadastrado: ' + (email || '(preencha aqui)') + '\n\n' +
    'Por favor, verifique o motivo e me ajude a reativar.',
  );
  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
}