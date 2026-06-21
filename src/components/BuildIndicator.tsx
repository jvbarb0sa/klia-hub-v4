import { useMemo } from 'react';

function getBuildEnv(): { mode: 'preview' | 'published'; label: string; fullVersion: string } {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const isPreview = host.includes('id-preview') || host.includes('localhost') || host.includes('127.0.0.1');
  const fullVersion = import.meta.env.VITE_APP_VERSION || "1.0.0";
  
  // Extrai apenas Major.Minor para exibir de forma elegante (ex: "1.5.61" -> "1.5")
  const parts = fullVersion.split('.');
  const displayVersion = parts.length >= 2 ? `${parts[0]}.${parts[1]}` : fullVersion;

  return isPreview
    ? { mode: 'preview', label: 'Preview', fullVersion }
    : { mode: 'published', label: `v${displayVersion}`, fullVersion };
}

export function BuildIndicator() {
  const env = useMemo(() => getBuildEnv(), []);

  return (
    <div 
      className="flex items-center gap-1.5 opacity-70 hover:opacity-100 transition-opacity cursor-default group"
      title={`Build: ${env.fullVersion}`}
    >
      <div 
        className={`w-1.5 h-1.5 rounded-full ${env.mode === 'preview' ? 'bg-amber-500' : 'bg-emerald-500'}`} 
      />
      <span className="font-mono text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
        {env.mode === 'preview' ? 'Preview' : `KLIA ${env.label}`}
      </span>
    </div>
  );
}
