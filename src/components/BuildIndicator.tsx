import { useMemo } from 'react';

function getBuildEnv(): { mode: 'preview' | 'published'; label: string } {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const isPreview = host.includes('id-preview') || host.includes('localhost') || host.includes('127.0.0.1');
  const version = import.meta.env.VITE_APP_VERSION || "1.5.0";
  return isPreview
    ? { mode: 'preview', label: 'Preview' }
    : { mode: 'published', label: `KLIA v${version}` };
}

export function BuildIndicator() {
  const env = useMemo(() => getBuildEnv(), []);
  const buildTime = useMemo(() => {
    const now = new Date();
    return now.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }, []);

  return (
    <div className="flex items-center gap-2">
      <span
        className="inline-flex items-center rounded-[6px] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
        style={{
          backgroundColor: env.mode === 'preview' ? 'rgba(232, 71, 42, 0.12)' : 'rgba(34, 197, 94, 0.12)',
          color: env.mode === 'preview' ? '#c2410c' : '#15803d',
          border: `1px solid ${env.mode === 'preview' ? 'rgba(232, 71, 42, 0.25)' : 'rgba(34, 197, 94, 0.25)'}`,
        }}
      >
        {env.label}
      </span>
      <span className="font-mono-data text-[10px] text-muted-foreground tabular-nums">
        {buildTime}
      </span>
    </div>
  );
}
