import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { SystemFlag } from '@/hooks/useSystemFlags';

/**
 * Kill switches — cada linha é um módulo do app.
 *
 * Ligado = módulo no ar. Desligar some com ele para todo mundo em ~1s, sem
 * deploy: a navegação esconde o item e a rota devolve uma tela de indisponível.
 *
 * Os `client.*` são os mais perigosos e os mais úteis: `client.financials`
 * desligado oculta valores de TODOS os portais de cliente na hora — a saída de
 * emergência para uma proposta que subiu com preço errado.
 */

interface KillSwitchGridProps {
  flags: SystemFlag[];
  onToggle: (key: string, enabled: boolean) => Promise<void>;
}

export function KillSwitchGrid({ flags, onToggle }: KillSwitchGridProps) {
  const [busy, setBusy] = useState<string | null>(null);

  const internal = flags.filter((f) => f.key.startsWith('module.'));
  const client = flags.filter((f) => f.key.startsWith('client.'));

  async function toggle(f: SystemFlag) {
    setBusy(f.key);
    try {
      await onToggle(f.key, !f.enabled);
      toast.success(f.enabled ? `${f.label} desligado.` : `${f.label} religado.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'O banco recusou a operação.');
    } finally {
      setBusy(null);
    }
  }

  const renderGroup = (title: string, items: SystemFlag[], danger = false) => (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span
          className={cn(
            'font-mono-data text-[10px] font-semibold uppercase tracking-[0.16em]',
            danger ? 'text-[#e8472a]/80' : 'text-white/35',
          )}
        >
          {title}
        </span>
        <div className="h-px flex-1 bg-white/[0.07]" />
      </div>
      <div className="flex flex-col">
        {items.map((f) => (
          <div
            key={f.key}
            className="group flex items-center gap-3 border-b border-white/[0.05] py-2.5 last:border-0"
          >
            <button
              type="button"
              role="switch"
              aria-checked={f.enabled}
              aria-label={f.label}
              disabled={busy === f.key}
              onClick={() => void toggle(f)}
              className={cn(
                'relative h-[18px] w-8 shrink-0 rounded-full transition-colors',
                'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#e8472a]/40',
                'disabled:opacity-50',
                f.enabled ? (danger ? 'bg-[#e8472a]' : 'bg-emerald-500/80') : 'bg-white/12',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white transition-transform',
                  f.enabled ? 'translate-x-[16px]' : 'translate-x-[2px]',
                )}
              />
            </button>

            <div className="min-w-0 flex-1">
              <span
                className={cn(
                  'text-[13px] transition-colors',
                  f.enabled ? 'text-white/85' : 'text-white/35 line-through',
                )}
              >
                {f.label}
              </span>
              {f.description && (
                <p className="mt-0.5 truncate text-[11px] text-white/30 group-hover:text-white/45">
                  {f.description}
                </p>
              )}
            </div>

            <span
              className={cn(
                'font-mono-data text-[10px] tracking-[0.1em] shrink-0',
                f.enabled ? 'text-white/30' : 'text-[#e8472a]/70',
              )}
            >
              {f.enabled ? 'NO AR' : 'OCULTO'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      {internal.length > 0 && renderGroup('Portal interno', internal)}
      {client.length > 0 && renderGroup('Portal do cliente — afeta clientes', client, true)}
    </div>
  );
}
