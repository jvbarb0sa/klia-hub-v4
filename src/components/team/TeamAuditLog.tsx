import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { History, Loader2, Pencil, Trash2, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';

type AuditRow = {
  id: string;
  user_id: string | null;
  action: 'INSERT' | 'UPDATE' | 'DELETE' | string;
  table_name: string;
  record_id: string;
  old_value: any;
  new_value: any;
  created_at: string;
};

const ACTION_LABEL: Record<string, string> = {
  INSERT: 'Adição',
  UPDATE: 'Edição',
  DELETE: 'Remoção',
};

const ACTION_ICON: Record<string, any> = {
  INSERT: UserPlus,
  UPDATE: Pencil,
  DELETE: Trash2,
};

function describeChange(row: AuditRow): { subject: string; detail: string } {
  const n = row.new_value || {};
  const o = row.old_value || {};
  const subject = n.name || o.name || row.record_id.slice(0, 8);

  if (row.action === 'INSERT') {
    return { subject, detail: `Novo membro: ${n.role || '—'} · ${n.email || '—'}` };
  }
  if (row.action === 'DELETE') {
    return { subject, detail: 'Membro removido (offboarding)' };
  }
  // UPDATE — diff nos campos relevantes
  const changes: string[] = [];
  if (o.name !== n.name) changes.push(`nome: "${o.name}" → "${n.name}"`);
  if (o.role !== n.role) changes.push(`cargo: "${o.role}" → "${n.role}"`);
  if (o.email !== n.email) changes.push(`e-mail: "${o.email}" → "${n.email}"`);
  if (o.deleted_at == null && n.deleted_at != null) changes.push('marcado como removido');
  if (o.deleted_at != null && n.deleted_at == null) changes.push('reintegrado à equipe');
  return { subject, detail: changes.length ? changes.join(' · ') : 'Alteração sem diff visível' };
}

export function TeamAuditLog() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [actors, setActors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('table_name', 'team_members')
        .order('created_at', { ascending: false })
        .limit(50);
      if (!alive) return;
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
      const list = (data || []) as AuditRow[];
      setRows(list);
      const ids = Array.from(new Set(list.map((r) => r.user_id).filter(Boolean))) as string[];
      if (ids.length) {
        const { data: profs } = await supabase.from('profiles').select('id, full_name').in('id', ids);
        if (!alive) return;
        const map: Record<string, string> = {};
        (profs || []).forEach((p: any) => { map[p.id] = p.full_name || ''; });
        setActors(map);
      }
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  return (
    <section className="mt-6 rounded-[6px] border border-border bg-card overflow-hidden">
      <header className="flex items-center gap-2 px-4 h-10 border-b border-border bg-muted/40">
        <History className="h-3.5 w-3.5 text-muted-foreground" />
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/90">
          Auditoria da equipe
        </h2>
        <span className="ml-auto text-[10px] text-muted-foreground/70">Últimas 50 alterações</span>
      </header>

      {loading ? (
        <div className="flex items-center gap-2 px-4 py-6 text-[12px] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Carregando histórico…
        </div>
      ) : error ? (
        <div className="px-4 py-6 text-[12px] text-destructive">Erro ao carregar auditoria: {error}</div>
      ) : rows.length === 0 ? (
        <div className="px-4 py-6 text-[12px] text-muted-foreground">
          Nenhuma alteração registrada ainda.
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((r) => {
            const Icon = ACTION_ICON[r.action] || Pencil;
            const { subject, detail } = describeChange(r);
            const actor = (r.user_id && actors[r.user_id]) || 'Sistema';
            return (
              <li key={r.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 px-4 py-2.5">
                <span
                  className={cn(
                    'mt-0.5 inline-flex items-center justify-center h-6 w-6 rounded-[4px] border',
                    r.action === 'DELETE' && 'border-destructive/30 text-destructive bg-destructive/5',
                    r.action === 'INSERT' && 'border-emerald-500/30 text-emerald-600 bg-emerald-500/5',
                    r.action === 'UPDATE' && 'border-border text-foreground bg-muted/40',
                  )}
                >
                  <Icon className="h-3 w-3" />
                </span>
                <div className="min-w-0">
                  <div className="text-[12px] text-foreground font-medium truncate">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground mr-2">
                      {ACTION_LABEL[r.action] || r.action}
                    </span>
                    {subject}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">{detail}</div>
                  <div className="text-[10px] text-muted-foreground/70 mt-0.5">
                    por <span className="text-foreground/80">{actor}</span>
                  </div>
                </div>
                <time className="text-[10px] text-muted-foreground/70 whitespace-nowrap pt-0.5">
                  {formatDistanceToNow(new Date(r.created_at), { addSuffix: true, locale: ptBR })}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}