import { ReactNode } from 'react';
import { Loader2, RotateCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageSkeleton } from '@/components/PageSkeleton';
import { useLoadingPhase } from '@/hooks/useLoadingPhase';
import { KliaLoader } from '@/components/loading/KliaLoader';

type PageSkeletonVariant =
  | 'dashboard' | 'table' | 'cards' | 'detail'
  | 'financial' | 'timeline' | 'profile' | 'chat';

interface LoadingStateProps {
  variant?: PageSkeletonVariant;
  /** Custom skeleton (overrides `variant`). Use for non-page surfaces. */
  skeleton?: ReactNode;
  onRetry?: () => void;
  audience?: 'internal' | 'client';
  hintMs?: number;
  timeoutMs?: number;
}

const COPY = {
  internal: {
    hint: 'Ainda carregando os dados…',
    title: 'Está demorando mais que o normal',
    body: 'A conexão pode estar instável. Tente novamente ou recarregue a página.',
    retry: 'Tentar novamente',
    reload: 'Recarregar página',
  },
  client: {
    hint: 'Ainda buscando informações…',
    title: 'Está demorando um pouco mais que o normal',
    body: 'A conexão pode estar instável. Você pode tentar novamente ou recarregar.',
    retry: 'Tentar novamente',
    reload: 'Recarregar',
  },
} as const;

export function LoadingState({
  variant = 'table',
  skeleton,
  onRetry,
  audience = 'internal',
  hintMs = 4000,
  timeoutMs = 12000,
}: LoadingStateProps) {
  const phase = useLoadingPhase(hintMs, timeoutMs);
  const copy = COPY[audience];

  if (phase === 'timeout') {
    return (
      <div className="p-4 md:p-7" role="status" aria-live="polite">
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-foreground">{copy.title}</h2>
              <p className="text-xs text-muted-foreground">{copy.body}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {onRetry && (
                <Button size="sm" variant="default" onClick={onRetry}>
                  <RotateCw className="h-3.5 w-3.5 mr-1.5" aria-hidden />
                  {copy.retry}
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => window.location.reload()}>
                {copy.reload}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" aria-busy="true">
      {phase === 'hint' && (
        <div className="px-4 md:px-7 pt-3 pb-1 flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" aria-label="Carregando" />
          <span>{copy.hint}</span>
        </div>
      )}
      {audience === 'client' ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <KliaLoader fullScreen={false} text={null} />
        </div>
      ) : (
        skeleton ?? <PageSkeleton variant={variant} />
      )}
    </div>
  );
}