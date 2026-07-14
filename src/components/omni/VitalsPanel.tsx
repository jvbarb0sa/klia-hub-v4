import { useSystemVitals } from '@/hooks/useSystemVitals';
import { cn } from '@/lib/utils';

/**
 * Vitais — quatro números que exigem ação, e nada além disso.
 *
 * Um número em alerta acende vermelho e explica o que significa. O resto fica
 * quieto: se tudo está calmo, o painel deve parecer calmo.
 */
export function VitalsPanel() {
  const { vitals, loading, lastSync } = useSystemVitals();

  return (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-[74px] animate-pulse rounded-[8px] border border-white/[0.06] bg-white/[0.02]"
              />
            ))
          : vitals.map((v) => {
              const alert = v.value > v.alertAbove;
              return (
                <div
                  key={v.key}
                  title={v.meaning}
                  className={cn(
                    'rounded-[8px] border p-3 transition-colors',
                    alert
                      ? 'border-[#e8472a]/40 bg-[#e8472a]/[0.06]'
                      : 'border-white/[0.06] bg-white/[0.02]',
                  )}
                >
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={cn(
                        'font-mono-data text-[22px] font-semibold leading-none tabular-nums',
                        alert ? 'text-[#e8472a]' : 'text-white/85',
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
                  <span className="mt-1.5 block truncate font-mono-data text-[10px] uppercase tracking-[0.1em] text-white/35">
                    {v.label}
                  </span>
                </div>
              );
            })}
      </div>

      {/* Só o que estiver em alerta ganha explicação. Silêncio quando está tudo bem. */}
      {vitals.some((v) => v.value > v.alertAbove) && (
        <ul className="mt-3 flex flex-col gap-1">
          {vitals
            .filter((v) => v.value > v.alertAbove)
            .map((v) => (
              <li
                key={v.key}
                className="font-mono-data text-[10px] leading-relaxed text-[#e8472a]/70"
              >
                {v.label}: {v.meaning}
              </li>
            ))}
        </ul>
      )}

      <p className="mt-auto pt-3 font-mono-data text-[10px] text-white/20">
        Janela de 24h · sincroniza a cada minuto
        {lastSync && ` · ${lastSync.toLocaleTimeString('pt-BR', { hour12: false })}`}
      </p>
    </div>
  );
}
