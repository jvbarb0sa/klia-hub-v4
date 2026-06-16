import { useEffect, useState } from 'react';
import { useIsFetching, useIsMutating, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/AuthProvider';
import { Activity, AlertOctagon, CheckCircle2, Loader2, X } from 'lucide-react';

interface CapturedError {
  message: string;
  source?: string;
  ts: number;
}

interface Props {
  onContinue: () => void;
}

/**
 * Preview-only diagnostic gate shown before the Agenda mounts.
 * Activated via ?diag=1. Shows: session status, pending React Query
 * requests, and any frontend errors captured since mount.
 */
export function AgendaDiagnosticsPanel({ onContinue }: Props) {
  const { user, profile, portalRoles, activePortal, loading } = useAuth();
  const queryClient = useQueryClient();
  const isFetching = useIsFetching();
  const isMutating = useIsMutating();
  const [errors, setErrors] = useState<CapturedError[]>([]);
  const [tick, setTick] = useState(0);

  // Capture window errors + unhandled rejections while panel is mounted.
  useEffect(() => {
    const onErr = (e: ErrorEvent) => {
      setErrors((prev) => [
        ...prev,
        { message: e.message || 'Unknown error', source: e.filename, ts: Date.now() },
      ]);
    };
    const onRej = (e: PromiseRejectionEvent) => {
      const msg =
        typeof e.reason === 'string'
          ? e.reason
          : e.reason?.message || JSON.stringify(e.reason);
      setErrors((prev) => [...prev, { message: `Promise: ${msg}`, ts: Date.now() }]);
    };
    window.addEventListener('error', onErr);
    window.addEventListener('unhandledrejection', onRej);
    return () => {
      window.removeEventListener('error', onErr);
      window.removeEventListener('unhandledrejection', onRej);
    };
  }, []);

  // Re-render every 500ms to refresh query cache snapshot.
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 500);
    return () => clearInterval(id);
  }, []);

  const queries = queryClient.getQueryCache().getAll();
  const pending = queries.filter((q) => q.state.fetchStatus === 'fetching');
  const errored = queries.filter((q) => q.state.status === 'error');

  const statusRow = (
    label: string,
    ok: boolean,
    value: string,
  ) => (
    <div className="flex items-center justify-between gap-3 py-1.5 text-[12px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1.5 font-mono text-foreground">
        {ok ? (
          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
        ) : (
          <AlertOctagon className="h-3 w-3 text-amber-500" />
        )}
        {value}
      </span>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-2xl border border-border rounded-[6px] bg-card">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-foreground" />
            <h1 className="text-[13px] font-semibold text-foreground">
              Modo Diagnóstico — Agenda
            </h1>
            <span className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground font-mono">
              preview
            </span>
          </div>
          <button
            onClick={onContinue}
            className="h-6 w-6 flex items-center justify-center rounded-[6px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="Fechar diagnóstico"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="p-5 space-y-5" data-tick={tick}>
          {/* Session */}
          <section>
            <h2 className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground mb-1.5">
              Sessão
            </h2>
            <div className="divide-y divide-border/50">
              {statusRow('Auth loading', !loading, loading ? 'true' : 'false')}
              {statusRow('User ID', !!user, user?.id?.slice(0, 8) ?? '—')}
              {statusRow('Profile', !!profile, profile?.full_name ?? '—')}
              {statusRow('Portal ativo', !!activePortal, activePortal ?? '—')}
              {statusRow(
                'Portais disponíveis',
                portalRoles.length > 0,
                portalRoles.join(', ') || '—',
              )}
            </div>
          </section>

          {/* Requests */}
          <section>
            <h2 className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground mb-1.5 flex items-center gap-2">
              Requests
              {(isFetching > 0 || isMutating > 0) && (
                <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
              )}
            </h2>
            <div className="text-[12px] text-muted-foreground space-y-1">
              <div className="flex justify-between">
                <span>Queries pendentes</span>
                <span className="font-mono text-foreground">{isFetching}</span>
              </div>
              <div className="flex justify-between">
                <span>Mutations em andamento</span>
                <span className="font-mono text-foreground">{isMutating}</span>
              </div>
              <div className="flex justify-between">
                <span>Total no cache</span>
                <span className="font-mono text-foreground">{queries.length}</span>
              </div>
            </div>

            {pending.length > 0 && (
              <ul className="mt-2 border border-border/50 rounded-[6px] divide-y divide-border/50 max-h-32 overflow-auto">
                {pending.map((q) => (
                  <li
                    key={q.queryHash}
                    className="px-2.5 py-1.5 text-[11px] font-mono text-foreground/80 truncate"
                    title={q.queryHash}
                  >
                    {JSON.stringify(q.queryKey)}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Errors */}
          <section>
            <h2 className="text-[10px] uppercase tracking-[0.1em] font-semibold text-muted-foreground mb-1.5">
              Erros ({errors.length + errored.length})
            </h2>
            {errors.length === 0 && errored.length === 0 ? (
              <p className="text-[12px] text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                Nenhum erro capturado.
              </p>
            ) : (
              <ul className="border border-border/50 rounded-[6px] divide-y divide-border/50 max-h-40 overflow-auto">
                {errored.map((q) => (
                  <li key={q.queryHash} className="px-2.5 py-1.5 text-[11px]">
                    <div className="font-mono text-destructive truncate">
                      query: {JSON.stringify(q.queryKey)}
                    </div>
                    <div className="text-muted-foreground truncate">
                      {(q.state.error as Error | null)?.message ?? 'unknown'}
                    </div>
                  </li>
                ))}
                {errors.map((e, i) => (
                  <li key={i} className="px-2.5 py-1.5 text-[11px]">
                    <div className="text-destructive font-mono truncate">{e.message}</div>
                    {e.source && (
                      <div className="text-muted-foreground truncate">{e.source}</div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-border bg-muted/30">
          <span className="text-[11px] text-muted-foreground">
            Ative com <span className="font-mono">?diag=1</span> na URL.
          </span>
          <Button
            size="sm"
            onClick={onContinue}
            className="h-10 sm:h-7 bg-foreground text-background hover:bg-foreground/90"
          >
            Continuar para Agenda
          </Button>
        </div>
      </div>
    </div>
  );
}