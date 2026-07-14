import { useState } from 'react';
import { AlertTriangle, Lock, Power } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { SystemFlag } from '@/hooks/useSystemFlags';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

/**
 * DEFCON — os dois protocolos que mexem com a plataforma inteira.
 *
 * Ambos exigem confirmação digitada. Não é fricção decorativa: um clique errado
 * aqui congela a KLIA para todo mundo, e o custo de um falso positivo é maior
 * que o custo de digitar seis letras.
 */

interface Protocol {
  key: 'maintenance_mode' | 'read_only_vault';
  icon: typeof Power;
  title: string;
  armed: string;
  effect: string;
  /** o que o protocolo NÃO faz — evita falsa sensação de segurança */
  caveat: string;
}

const PROTOCOLS: Protocol[] = [
  {
    key: 'maintenance_mode',
    icon: Power,
    title: 'MODO MANUTENÇÃO',
    armed: 'PLATAFORMA EM MANUTENÇÃO',
    effect:
      'Todos que não são admin caem numa tela de manutenção na hora. Vocês dois continuam navegando normalmente.',
    caveat:
      'A sessão deles não é destruída no servidor — é a aplicação que os barra. Para revogação real de token, use o painel do Supabase.',
  },
  {
    key: 'read_only_vault',
    icon: Lock,
    title: 'COFRE SOMENTE-LEITURA',
    armed: 'BANCO CONGELADO',
    effect:
      'O Postgres recusa qualquer criação, edição ou exclusão de quem não é admin. Bloqueio real, no banco — não adianta burlar o front.',
    caveat:
      'A auditoria e as notificações seguem gravando de propósito: congelar o rastro durante um incidente seria cegueira.',
  },
];

interface DefconPanelProps {
  flags: Record<string, SystemFlag>;
  onToggle: (key: string, enabled: boolean) => Promise<void>;
}

export function DefconPanel({ flags, onToggle }: DefconPanelProps) {
  const [pending, setPending] = useState<Protocol | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);

  const active = pending ? (flags[pending.key]?.enabled ?? false) : false;
  // Desarmar é seguro (volta ao normal) → sem digitação. Armar exige.
  const needsTyping = !active;
  const canConfirm = !needsTyping || confirmText.trim().toUpperCase() === 'ATIVAR';

  async function confirm() {
    if (!pending || !canConfirm) return;
    setBusy(true);
    try {
      await onToggle(pending.key, !active);
      toast.success(active ? `${pending.title} desativado.` : `${pending.title} ATIVO.`);
      setPending(null);
      setConfirmText('');
    } catch (e) {
      // RLS recusou: quem chamou não é admin de verdade.
      toast.error(e instanceof Error ? e.message : 'O banco recusou a operação.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {PROTOCOLS.map((p) => {
          const on = flags[p.key]?.enabled ?? false;
          const Icon = p.icon;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => {
                setPending(p);
                setConfirmText('');
              }}
              className={cn(
                'group relative overflow-hidden rounded-[10px] border p-4 text-left transition-all',
                'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#e8472a]/40',
                on
                  ? 'border-[#e8472a]/60 bg-[#e8472a]/[0.07] shadow-[0_0_30px_-8px_rgba(232,71,42,0.45)]'
                  : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]',
              )}
            >
              {on && (
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-[2px] animate-pulse bg-[#e8472a]"
                />
              )}
              <div className="flex items-start gap-3">
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0 mt-0.5',
                    on ? 'text-[#e8472a]' : 'text-white/40 group-hover:text-white/70',
                  )}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'font-mono-data text-[11px] font-semibold tracking-[0.12em]',
                        on ? 'text-[#e8472a]' : 'text-white/70',
                      )}
                    >
                      {p.title}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        on ? 'bg-[#e8472a] animate-pulse' : 'bg-white/20',
                      )}
                    />
                  </div>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-white/45">
                    {on ? p.armed : p.effect}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <AlertDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent className="dark border-[#e8472a]/30 bg-[#0a0a0a]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 font-mono-data text-[13px] tracking-[0.1em] text-[#e8472a]">
              <AlertTriangle className="h-4 w-4" />
              {active ? 'DESARMAR' : 'ARMAR'} — {pending?.title}
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3 text-[13px] leading-relaxed text-white/60">
              <span className="block">
                {active
                  ? 'A plataforma volta ao normal imediatamente.'
                  : pending?.effect}
              </span>
              {!active && pending && (
                <span className="block rounded-[6px] border border-white/10 bg-white/[0.03] p-2.5 text-[12px] text-white/45">
                  <strong className="text-white/70">Não faz:</strong> {pending.caveat}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {needsTyping && (
            <label className="block">
              <span className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-white/40">
                Digite ATIVAR para confirmar
              </span>
              <input
                autoFocus
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && canConfirm && void confirm()}
                className="mt-1.5 w-full rounded-[6px] border border-white/15 bg-black/40 px-3 py-2 font-mono-data text-[13px] tracking-[0.1em] text-white outline-none placeholder:text-white/20 focus:border-[#e8472a]/60"
                placeholder="ATIVAR"
              />
            </label>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 bg-transparent text-white/70 hover:bg-white/5 hover:text-white">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={!canConfirm || busy}
              onClick={(e) => {
                e.preventDefault();
                void confirm();
              }}
              className="bg-[#e8472a] text-white hover:bg-[#e8472a]/85 disabled:opacity-40"
            >
              {busy ? 'Executando…' : active ? 'Desarmar' : 'Executar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
