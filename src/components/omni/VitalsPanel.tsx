import { useSystemVitals } from '@/hooks/useSystemVitals';
import { cn } from '@/lib/utils';

/**
 * Vitais — quatro números que exigem ação, e nada além disso.
 *
 * Um número em alerta acende e explica o que significa. O resto fica quieto:
 * se está tudo calmo, o painel deve parecer calmo.
 *
 * Contraste: ver tokens.ts. Os rótulos estavam em white/35 (3.07:1) — legíveis
 * só para quem já sabia o que estava escrito. Agora white/60 (7.33:1).
 */
export function VitalsPanel() {
  const { vitals, loading, lastSync } = useSystemVitals();
  const alerts = vitals.filter((v) => v.value > v.alertAbove);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-[70px] animate-pulse rounded-[8px] border border-white/[0.09] bg-white/[0.03]"
              />
            ))
          : vitals.map((v) => {
              const alert = v.value > v.alertAbove;
              return (
                <div
                  key={v.key}
                  title={v.meaning}
                  className={cn(
                    'relative overflow-hidden rounded-[8px] border p-3 transition-colors',
                    alert
                      ? 'border-[#e8472a]/50 bg-[#e8472a]/10'
                      : 'border-white/[0.09] bg-white/[0.03]',
                  )}
                >
                  {alert && (
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-0 w-[2px] bg-[#e8472a]"
                    />
                  )}
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={cn(
                        'font-mono-data text-[24px] font-semibold leading-none tabular-nums',
                        alert ? 'text-[#e8472a]' : 'text-white',
                      )}
                    >
                      {v.value}
                    </span>
                    {alert && (
                      <span
                        aria-hidden
                        className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e8472a]"
                      />
                    )}
                  </div>
                  <span className="mt-2 block truncate font-mono-data text-[9.5px] uppercase tracking-[0.1em] text-white/60">
                    {v.label}
                  </span>
                </div>
              );
            })}
      </div>

      {alerts.length > 0 && (
        <ul className="flex flex-col gap-1">
          {alerts.map((v) => (
            <li
              key={v.key}
              className="font-mono-data text-[10.5px] leading-relaxed text-[#e8472a]"
            >
              <strong className="font-semibold">{v.label}:</strong> {v.meaning}
            </li>
          ))}
        </ul>
      )}

      <p className="font-mono-data text-[9.5px] text-white/50">
        Janela de 24h · sincroniza a cada minuto
        {lastSync && ` · ${lastSync.toLocaleTimeString('pt-BR', { hour12: false })}`}
      </p>
    </div>
  );
}
