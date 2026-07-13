import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { subDays } from 'date-fns';

export type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE';
export type AuditPeriod = '7' | '30' | '90' | 'all';

export interface AuditLogEntry {
  id: string;
  user_id: string;
  action: AuditAction;
  table_name: string;
  record_id: string;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: string;
  user_name: string;
  user_email: string;
}

interface UseAuditLogsOptions {
  actionFilter: AuditAction | 'ALL';
  tableFilter: string;
  period: AuditPeriod;
  /** Filtro parcial (case-insensitive) por e-mail do usuário. */
  emailQuery?: string;
  /** Busca livre parcial em tabela, record_id, nome ou e-mail do usuário. */
  searchQuery?: string;
}

type ManagedUser = { user_id: string; email: string | null; full_name: string | null };

/**
 * Resolve os user_ids que casam com filtros de e-mail e busca livre
 * a partir do RPC `list_managed_users` (dataset pequeno de admins).
 * Devolve também maps de nome/e-mail para hidratar as linhas retornadas.
 */
async function resolveUserMatches(emailQuery?: string, searchQuery?: string) {
  const email = (emailQuery ?? '').trim().toLowerCase();
  const search = (searchQuery ?? '').trim().toLowerCase();

  const { data: managed } = await supabase.rpc('list_managed_users');
  const list = (managed as ManagedUser[] | null) ?? [];

  const emailMap: Record<string, string> = {};
  const profileMap: Record<string, string> = {};
  for (const m of list) {
    emailMap[m.user_id] = m.email ?? '';
    profileMap[m.user_id] = m.full_name || 'Usuário';
  }

  const emailUserIds = email
    ? list.filter(m => (m.email ?? '').toLowerCase().includes(email)).map(m => m.user_id)
    : null;

  const searchUserIds = search
    ? list.filter(m =>
        (m.email ?? '').toLowerCase().includes(search) ||
        (m.full_name ?? '').toLowerCase().includes(search)
      ).map(m => m.user_id)
    : [];

  return { emailUserIds, searchUserIds, emailMap, profileMap };
}

/** Sanitiza o padrão ILIKE para uso dentro de `.or(...)` do PostgREST. */
function sanitizeIlike(q: string): string {
  return q.replace(/[,()"]/g, '_');
}

/** Aplica todos os filtros de backend (ação, tabela, período, e-mail, busca). */
function applyBackendFilters(
  query: any,
  opts: UseAuditLogsOptions,
  match: { emailUserIds: string[] | null; searchUserIds: string[] },
) {
  if (opts.actionFilter !== 'ALL') query = query.eq('action', opts.actionFilter);
  if (opts.tableFilter && opts.tableFilter !== 'all') query = query.eq('table_name', opts.tableFilter);
  if (opts.period !== 'all') {
    const since = subDays(new Date(), Number(opts.period)).toISOString();
    query = query.gte('created_at', since);
  }
  if (match.emailUserIds !== null) {
    // Nenhum usuário casou o e-mail → força result vazio via UUID inválido.
    const ids = match.emailUserIds.length
      ? match.emailUserIds
      : ['00000000-0000-0000-0000-000000000000'];
    query = query.in('user_id', ids);
  }
  const q = (opts.searchQuery ?? '').trim();
  if (q) {
    const safe = sanitizeIlike(q);
    const parts = [`table_name.ilike.%${safe}%`, `record_id.ilike.%${safe}%`];
    if (match.searchUserIds.length) parts.push(`user_id.in.(${match.searchUserIds.join(',')})`);
    query = query.or(parts.join(','));
  }
  return query;
}

/**
 * Busca TODOS os registros da auditoria respeitando os filtros de backend
 * (ação, tabela, período, e-mail, busca livre), paginando em lotes de até
 * 1000 linhas para não estourar o limite padrão do PostgREST.
 */
export async function fetchAllAuditLogs({
  actionFilter,
  tableFilter,
  period,
  emailQuery,
  searchQuery,
  pageSize = 1000,
  maxRows = 50_000,
  onProgress,
}: UseAuditLogsOptions & {
  pageSize?: number;
  maxRows?: number;
  onProgress?: (loaded: number) => void;
}): Promise<AuditLogEntry[]> {
  const match = await resolveUserMatches(emailQuery, searchQuery);
  const all: any[] = [];
  let from = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    let query = supabase
      .from('audit_logs')
      .select('id, user_id, action, table_name, record_id, old_value, new_value, created_at')
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1);
    query = applyBackendFilters(query, { actionFilter, tableFilter, period, emailQuery, searchQuery }, match);

    const { data, error } = await query;
    if (error) throw error;
    const batch = data ?? [];
    all.push(...batch);
    onProgress?.(all.length);
    if (batch.length < pageSize) break;
    if (all.length >= maxRows) break;
    from += pageSize;
  }

  return all.map<AuditLogEntry>(l => ({
    id: l.id,
    user_id: l.user_id,
    action: l.action as AuditAction,
    table_name: l.table_name,
    record_id: l.record_id,
    old_value: l.old_value as Record<string, unknown> | null,
    new_value: l.new_value as Record<string, unknown> | null,
    created_at: l.created_at,
    user_name: match.profileMap[l.user_id] || 'Sistema',
    user_email: match.emailMap[l.user_id] || '',
  }));
}

export function useAuditLogs({ actionFilter, tableFilter, period, emailQuery, searchQuery }: UseAuditLogsOptions) {
  return useQuery({
    queryKey: ['audit-logs', actionFilter, tableFilter, period, emailQuery ?? '', searchQuery ?? ''],
    queryFn: async () => {
      const match = await resolveUserMatches(emailQuery, searchQuery);
      let query = supabase
        .from('audit_logs')
        .select('id, user_id, action, table_name, record_id, old_value, new_value, created_at')
        .order('created_at', { ascending: false })
        .limit(500);
      query = applyBackendFilters(query, { actionFilter, tableFilter, period, emailQuery, searchQuery }, match);

      const { data: logs, error } = await query;
      if (error) throw error;

      const entries: AuditLogEntry[] = (logs || []).map(l => ({
        id: l.id,
        user_id: l.user_id,
        action: l.action as AuditAction,
        table_name: l.table_name,
        record_id: l.record_id,
        old_value: l.old_value as Record<string, unknown> | null,
        new_value: l.new_value as Record<string, unknown> | null,
        created_at: l.created_at,
        user_name: match.profileMap[l.user_id] || 'Sistema',
        user_email: match.emailMap[l.user_id] || '',
      }));

      const counts = {
        total: entries.length,
        inserts: entries.filter(e => e.action === 'INSERT').length,
        updates: entries.filter(e => e.action === 'UPDATE').length,
        deletes: entries.filter(e => e.action === 'DELETE').length,
      };

      const tables = [...new Set(entries.map(e => e.table_name))].sort();

      return { entries, counts, tables };
    },
  });
}
