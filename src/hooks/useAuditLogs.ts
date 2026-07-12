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
}

/**
 * Busca TODOS os registros da auditoria respeitando os filtros de backend
 * (ação, tabela, período), paginando em lotes para não estourar o limite
 * padrão do PostgREST (max 1000 linhas por chamada). Usado por exportações
 * completas — as demais telas continuam usando `useAuditLogs`.
 */
export async function fetchAllAuditLogs({
  actionFilter,
  tableFilter,
  period,
  pageSize = 1000,
  maxRows = 50_000,
  onProgress,
}: UseAuditLogsOptions & {
  pageSize?: number;
  maxRows?: number;
  onProgress?: (loaded: number) => void;
}): Promise<AuditLogEntry[]> {
  const all: NonNullable<Awaited<ReturnType<typeof supabase.from<'audit_logs'>>['select']>>['data'] = [] as any;
  let from = 0;
  // Loop de paginação — encerra quando o backend retorna menos que pageSize
  // ou atingimos o teto de segurança (`maxRows`).
  // eslint-disable-next-line no-constant-condition
  while (true) {
    let query = supabase
      .from('audit_logs')
      .select('id, user_id, action, table_name, record_id, old_value, new_value, created_at')
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1);

    if (actionFilter !== 'ALL') query = query.eq('action', actionFilter);
    if (tableFilter && tableFilter !== 'all') query = query.eq('table_name', tableFilter);
    if (period !== 'all') {
      const since = subDays(new Date(), Number(period)).toISOString();
      query = query.gte('created_at', since);
    }

    const { data, error } = await query;
    if (error) throw error;
    const batch = data ?? [];
    (all as any[]).push(...batch);
    onProgress?.((all as any[]).length);
    if (batch.length < pageSize) break;
    if ((all as any[]).length >= maxRows) break;
    from += pageSize;
  }

  const logs = all as any[];
  const userIds = [...new Set(logs.map(l => l.user_id))];
  let profileMap: Record<string, string> = {};
  let emailMap: Record<string, string> = {};
  if (userIds.length > 0) {
    const [{ data: profiles }, { data: managed }] = await Promise.all([
      supabase.from('profiles').select('id, full_name').in('id', userIds),
      supabase.rpc('list_managed_users'),
    ]);
    if (profiles) profileMap = Object.fromEntries(profiles.map(p => [p.id, p.full_name || 'Usuário']));
    if (managed) {
      emailMap = Object.fromEntries(
        (managed as Array<{ user_id: string; email: string | null }>).map(m => [m.user_id, m.email || ''])
      );
    }
  }

  return logs.map<AuditLogEntry>(l => ({
    id: l.id,
    user_id: l.user_id,
    action: l.action as AuditAction,
    table_name: l.table_name,
    record_id: l.record_id,
    old_value: l.old_value as Record<string, unknown> | null,
    new_value: l.new_value as Record<string, unknown> | null,
    created_at: l.created_at,
    user_name: profileMap[l.user_id] || 'Sistema',
    user_email: emailMap[l.user_id] || '',
  }));
}

export function useAuditLogs({ actionFilter, tableFilter, period }: UseAuditLogsOptions) {
  return useQuery({
    queryKey: ['audit-logs', actionFilter, tableFilter, period],
    queryFn: async () => {
      let query = supabase
        .from('audit_logs')
        .select('id, user_id, action, table_name, record_id, old_value, new_value, created_at')
        .order('created_at', { ascending: false })
        .limit(500);

      if (actionFilter !== 'ALL') {
        query = query.eq('action', actionFilter);
      }
      if (tableFilter && tableFilter !== 'all') {
        query = query.eq('table_name', tableFilter);
      }
      if (period !== 'all') {
        const since = subDays(new Date(), Number(period)).toISOString();
        query = query.gte('created_at', since);
      }

      const { data: logs, error } = await query;
      if (error) throw error;

      // Fetch unique user ids and get profiles + emails (via list_managed_users RPC)
      const userIds = [...new Set((logs || []).map(l => l.user_id))];
      let profileMap: Record<string, string> = {};
      let emailMap: Record<string, string> = {};

      if (userIds.length > 0) {
        const [{ data: profiles }, { data: managed }] = await Promise.all([
          supabase.from('profiles').select('id, full_name').in('id', userIds),
          supabase.rpc('list_managed_users'),
        ]);
        if (profiles) {
          profileMap = Object.fromEntries(profiles.map(p => [p.id, p.full_name || 'Usuário']));
        }
        if (managed) {
          emailMap = Object.fromEntries(
            (managed as Array<{ user_id: string; email: string | null }>).map(m => [m.user_id, m.email || ''])
          );
        }
      }

      const entries: AuditLogEntry[] = (logs || []).map(l => ({
        id: l.id,
        user_id: l.user_id,
        action: l.action as AuditAction,
        table_name: l.table_name,
        record_id: l.record_id,
        old_value: l.old_value as Record<string, unknown> | null,
        new_value: l.new_value as Record<string, unknown> | null,
        created_at: l.created_at,
        user_name: profileMap[l.user_id] || 'Sistema',
        user_email: emailMap[l.user_id] || '',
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
