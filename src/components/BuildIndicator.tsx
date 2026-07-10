import { useMemo } from 'react';
import { APP_VERSION } from '@/config/changelog';
import { useChangelogStore } from '@/stores/changelogStore';
import { cn } from '@/lib/utils';

function getBuildEnv(): { isPreview: boolean; version: string } {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const isPreview =
    host.includes('id-preview') || host.includes('localhost') || host.includes('127.0.0.1');
  return { isPreview, version: APP_VERSION };
}

interface BuildIndicatorProps {
  /**
   * Quando true, clicar abre as notas da versão.
   * Só o portal interno monta o <ChangelogModal/>, então o portal do cliente
   * usa a variante estática — senão o clique não abriria nada.
   */
  interactive?: boolean;
}

/**
 * Indicador da versão do build.
 * Ponto âmbar em preview, verde em produção, e laranja da marca quando há
 * uma release publicada que este navegador ainda não leu.
 */
export function BuildIndicator({ interactive = false }: BuildIndicatorProps) {
  const { isPreview, version } = useMemo(() => getBuildEnv(), []);
  const { open, hasUnread } = useChangelogStore();

  const label = isPreview ? 'Preview' : `KLIA v${version}`;
  const showUnread = interactive && hasUnread;

  const dot = (
    <span
      aria-hidden
      className={cn(
        'h-1.5 w-1.5 shrink-0 rounded-full',
        showUnread ? 'bg-primary' : isPreview ? 'bg-status-warning' : 'bg-status-success',
      )}
    />
  );

  const text = (
    <span className="font-mono-data text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
      {label}
    </span>
  );

  if (!interactive) {
    return (
      <div className="flex items-center gap-1.5 opacity-70" title={`Build ${version}`}>
        {dot}
        {text}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={open}
      title={showUnread ? `Novidades da versão ${version}` : `Build ${version} — ver notas`}
      aria-label={`Versão ${version}. Abrir notas da versão.`}
      className="group flex items-center gap-1.5 rounded-[6px] px-1.5 py-1 opacity-70 transition-opacity hover:bg-accent hover:opacity-100"
    >
      {dot}
      <span className="font-mono-data text-[10px] font-medium uppercase tracking-wide text-muted-foreground group-hover:text-foreground">
        {label}
      </span>
    </button>
  );
}
