import { useEffect, useState } from 'react';
import { RefreshCw, Shield, Check, Copy, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface RoleRow {
  role: string;
  internal_access_level: string | null;
}

const LEVEL_LABEL: Record<string, string> = {
  admin: 'Modo DEUS (admin)',
  engineer: 'Engenharia',
  viewer: 'Somente leitura',
};

// Fallback padrão quando o backend ainda não definiu internal_access_level
// para um usuário com papel "internal" (ou quando o valor vier null/undefined).
const DEFAULT_INTERNAL_LEVEL = 'admin';

export default function AccessLevelCard() {
  const { user, refreshAccess, accessRefreshing, accessLastRefreshAt } = useAuth();
  const [rows, setRows] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [pulse, setPulse] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const fetchRoles = async () => {
    if (!user?.id) return;
    setLoading(true);
    setLastError(null);
    try {
      let res = await supabase
        .from('user_roles')
        .select('role, internal_access_level')
        .eq('user_id', user.id);

      // Fallback caso a coluna ainda não exista no ambiente.
      if (res.error && (res.error as any).code === '42703') {
        res = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id) as any;
      }
      if (res.error) throw res.error;

      setRows((res.data as RoleRow[]) ?? []);
      setLastSync(new Date());
      setPulse(true);
      setTimeout(() => setPulse(false), 800);
      // Propaga para o AuthProvider (portalRoles + internalAccessLevel).
      await refreshAccess();
    } catch (err: any) {
      const message = err?.message ?? 'Erro desconhecido';
      setLastError(message);
      toast.error('Falha ao sincronizar acesso', { description: message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRoles(); /* eslint-disable-next-line */ }, [user?.id]);

  // Fonte unificada: reflete refresh disparado por realtime/polling/foco no AuthProvider.
  const isRefreshing = loading || accessRefreshing;
  const effectiveLastSync = accessLastRefreshAt ?? lastSync;

  const internal = rows.find(r => r.role === 'internal');
  const rawLevel = internal?.internal_access_level ?? null;
  const level = internal ? (rawLevel ?? DEFAULT_INTERNAL_LEVEL) : null;
  const usingFallback = !!internal && !rawLevel;
  const isGod = level === 'admin';

  const handleCopy = async () => {
    const lines = [
      `Usuário: ${user?.email ?? user?.id ?? '—'}`,
      `User ID: ${user?.id ?? '—'}`,
      `Papéis: ${rows.length ? rows.map(r => r.role).join(', ') : '—'}`,
      `Nível interno: ${level ?? '—'}`,
      `Sincronizado em: ${(lastSync ?? new Date()).toISOString()}`,
    ];
    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copiado para a área de transferência');
    } catch {
      toast.error('Não foi possível copiar');
    }
  };

  return (
    <div className="bg-card border border-border rounded-[8px] p-5 md:p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className={cn(
            'h-9 w-9 rounded-[6px] flex items-center justify-center shrink-0 border transition-colors',
            isGod ? 'bg-amber-500/10 border-amber-500/30 text-amber-600'
                  : 'bg-muted border-border text-muted-foreground'
          )}>
            <Shield className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-semibold text-foreground">Meu acesso</p>
            <p className="text-muted-foreground text-[13px] mt-0.5">
              Papéis e nível carregados diretamente do backend.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
            disabled={rows.length === 0}
            title="Copiar meu acesso em texto"
          >
            <Copy className="h-3.5 w-3.5 mr-1.5" />
            Copiar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchRoles}
            disabled={isRefreshing}
            aria-busy={isRefreshing}
            aria-live="polite"
            className={cn(lastError && !isRefreshing && 'border-destructive/50 text-destructive hover:text-destructive')}
            title={lastError ?? undefined}
          >
            {lastError && !isRefreshing ? (
              <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />
            ) : (
              <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', isRefreshing && 'animate-spin')} />
            )}
            {isRefreshing
              ? 'Sincronizando…'
              : lastError
                ? 'Tentar novamente'
                : 'Sincronizar'}
          </Button>
        </div>
      </div>

      {lastError && !isRefreshing && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-[6px] border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive"
        >
          <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">
            Não foi possível sincronizar: {lastError}
          </span>
        </div>
      )}

      <div className={cn(
        'grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-[6px] bg-muted/30 border border-border/50 transition-colors',
        pulse && 'bg-emerald-500/5 border-emerald-500/30'
      )}>
        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Papéis</span>
          <div className="flex flex-wrap gap-1.5">
            {rows.length === 0 ? (
              <span className="text-sm text-muted-foreground">—</span>
            ) : rows.map(r => (
              <Badge key={r.role} variant="secondary" className="font-mono-data text-[11px]">
                {r.role}
              </Badge>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Nível interno</span>
          <p className={cn(
            'text-sm font-medium font-mono-data flex items-center gap-1.5',
            isGod ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
          )}>
            {level ? (LEVEL_LABEL[level] ?? level) : '—'}
            {usingFallback && (
              <span className="text-[10px] font-normal uppercase tracking-wider text-muted-foreground">
                (padrão)
              </span>
            )}
          </p>
        </div>

        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Última sincronização</span>
          <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
            {isRefreshing ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 text-muted-foreground animate-spin" />
                <span className="text-muted-foreground">Atualizando…</span>
              </>
            ) : effectiveLastSync ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                {effectiveLastSync.toLocaleTimeString('pt-BR')}
              </>
            ) : '—'}
          </p>
        </div>
      </div>

      {usingFallback && (
        <p className="text-[11px] text-muted-foreground mt-3">
          Nível não definido — usando fallback <span className="font-mono-data">{DEFAULT_INTERNAL_LEVEL}</span>.
          Para aplicar mudanças de nível, faça logout e login novamente.
        </p>
      )}
    </div>
  );
}
