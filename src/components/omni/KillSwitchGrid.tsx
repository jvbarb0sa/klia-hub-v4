import { useState } from 'react';
import { PowerOff } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { SystemFlag } from '@/hooks/useSystemFlags';

/**
 * Kill switches — cada linha é um módulo do app.
 *
 * Ligado = módulo no ar. Desligar some com ele para todo mundo em ~1s, sem
 * deploy: a navegação esconde o item na hora.
 *
 * Os `client.*` são os mais perigosos e os mais úteis: `client.financials`
 * desligado oculta valores de TODOS os portais de cliente — a saída de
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

  // Painel vazio e mudo era o pior estado possível: parecia funcionando.
  if (flags.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 py-8 text-center">
        <PowerOff className="h-5 w-5 text-[#A1A6AD]" />
        <p className="font-mono-data text-[11px] leading-relaxed text-[#C3C7CC]">
          Nenhum kill switch carregado.
          <br />
          <span className="text-[#A1A6AD]">
            A tabela system_flags não respondeu — veja o aviso acima.
          </span>
        </p>
      </div>
    );
  }

  const renderGroup = (title: string, items: SystemFlag[], danger = false) => (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span
          className={cn(
            'font-mono-data text-[9.5px] font-semibold uppercase tracking-[0.14em]',
            danger ? 'text-[#FF7F63]' : 'text-[#C3C7CC]',
          )}
        >
          {title}
        </span>
        <div className="h-px flex-1 bg-[#2E323A]" />
      </div>

      <div className="flex flex-col">
        {items.map((f) => (
          <div
            key={f.key}
            className="group flex items-center gap-3 border-b border-[#2E323A] py-2.5 last:border-0"
          >
            <button
              type="button"
              role="switch"
              aria-checked={f.enabled}
              aria-label={f.label}
              disabled={busy === f.key}
              onClick={() => void toggle(f)}
              className={cn(
                'relative h-[18px] w-8 shrink-0 rounded-full transition-colors disabled:opacity-50',
                'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#e8472a]/40',
                f.enabled
                  ? danger
                    ? 'bg-[#e8472a]'
                    : 'bg-[#34D399]'
                  : 'bg-[#4A5058]',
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
                  'block truncate text-[13px] transition-colors',
                  f.enabled ? 'text-[#E8EAED]' : 'text-[#A1A6AD] line-through',
                )}
              >
                {f.label}
              </span>
              {f.description && (
                <p className="truncate text-[10.5px] text-[#A1A6AD]">{f.description}</p>
              )}
            </div>

            <span
              className={cn(
                'shrink-0 font-mono-data text-[9.5px] font-semibold tracking-[0.1em]',
                f.enabled ? 'text-[#A1A6AD]' : 'text-[#FF7F63]',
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
