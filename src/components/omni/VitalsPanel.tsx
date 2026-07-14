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
/**
 * Pulso: 24h de atividade real, hora a hora. Cada barra é a contagem verdadeira
 * de ações naquele intervalo — nada de curva inventada a partir de um número só.
 * Serve para uma leitura instantânea: o sistema está respirando ou parou?
 */
function Pulse({ buckets }: { buckets: number[] }) {
  if (buckets.length === 0) return null;
  const max = Math.max(...buckets, 1);
  const total = buckets.reduce((a, b) => a + b, 0);
  const nowIdx = buckets.length - 1;

  return (
    <div className="flex items-end gap-3">
      <div
        className="flex h-8 flex-1 items-end gap-[2px]"
        role="img"
        aria-label={`Atividade por hora nas últimas 24 horas: ${total} ações no total.`}
      >
        {buckets.map((n, i) => (
          <div
            key={i}
            title={`${n} ${n === 1 ? 'ação' : 'ações'} · ${23 - i}h atrás`}
            className={cn(
              'min-h-[2px] flex-1 rounded-[1px] transition-colors',
              n === 0 && 'bg-[#2E323A]',
              n > 0 && i === nowIdx && 'bg-[#FF7F63]',
              n > 0 && i !== nowIdx && 'bg-[#4A5058] hover:bg-[#6E747C]',
            )}
            style={{ height: n === 0 ? 2 : `${Math.max(8, (n / max) * 100)}%` }}
          />
        ))}
      </div>
      <span className="shrink-0 font-mono-data text-[9.5px] uppercase tracking-[0.1em] text-[#A1A6AD]">
        pulso 24h
      </span>
    </div>
  );
}

export function VitalsPanel() {
  const { vitals, pulse, loading, lastSync } = useSystemVitals();
  const alerts = vitals.filter((v) => v.value > v.alertAbove);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-[70px] animate-pulse rounded-[8px] border border-[#2E323A] bg-[#101114]"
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
                      : 'border-[#2E323A] bg-[#101114]',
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
                        alert ? 'text-[#FF7F63]' : 'text-[#E8EAED]',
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
                  <span className="mt-2 block truncate font-mono-data text-[9.5px] uppercase tracking-[0.1em] text-[#C3C7CC]">
                    {v.label}
                  </span>
                </div>
              );
            })}
      </div>

      {!loading && <Pulse buckets={pulse} />}

      {alerts.length > 0 && (
        <ul className="flex flex-col gap-1">
          {alerts.map((v) => (
            <li
              key={v.key}
              className="font-mono-data text-[10.5px] leading-relaxed text-[#FF7F63]"
            >
              <strong className="font-semibold">{v.label}:</strong> {v.meaning}
            </li>
          ))}
        </ul>
      )}

      <p className="font-mono-data text-[9.5px] text-[#A1A6AD]">
        Janela de 24h · sincroniza a cada minuto
        {lastSync && ` · ${lastSync.toLocaleTimeString('pt-BR', { hour12: false })}`}
      </p>
    </div>
  );
}
