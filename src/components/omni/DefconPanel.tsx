import { useEffect, useState } from 'react';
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
  /** a palheta ⌘K pede para abrir este protocolo — ela nunca arma sozinha */
  focusKey?: 'maintenance_mode' | 'read_only_vault' | null;
  onFocusHandled?: () => void;
}

export function DefconPanel({
  flags,
  onToggle,
  focusKey,
  onFocusHandled,
}: DefconPanelProps) {
  const [pending, setPending] = useState<Protocol | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);

  // A palheta leva você até aqui, mas a confirmação digitada continua obrigatória:
  // congelar a plataforma não pode estar a um Enter de quem digitou rápido demais.
  useEffect(() => {
    if (!focusKey) return;
    const p = PROTOCOLS.find((x) => x.key === focusKey);
    if (p) {
      setPending(p);
      setConfirmText('');
    }
    onFocusHandled?.();
  }, [focusKey, onFocusHandled]);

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
                  : 'border-[#6E747C] bg-[#101114] hover:border-[#6E747C] hover:bg-[#16181C]',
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
                    on ? 'text-[#FF7F63]' : 'text-[#C3C7CC] group-hover:text-[#C3C7CC]',
                  )}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'font-mono-data text-[11px] font-semibold tracking-[0.12em]',
                        on ? 'text-[#FF7F63]' : 'text-[#C3C7CC]',
                      )}
                    >
                      {p.title}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        on ? 'bg-[#e8472a] animate-pulse' : 'bg-[#4A5058]',
                      )}
                    />
                  </div>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[#C3C7CC]">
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
            <AlertDialogTitle className="flex items-center gap-2 font-mono-data text-[13px] tracking-[0.1em] text-[#FF7F63]">
              <AlertTriangle className="h-4 w-4" />
              {active ? 'DESARMAR' : 'ARMAR'} — {pending?.title}
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3 text-[13px] leading-relaxed text-[#C3C7CC]">
              <span className="block">
                {active
                  ? 'A plataforma volta ao normal imediatamente.'
                  : pending?.effect}
              </span>
              {!active && pending && (
                <span className="block rounded-[6px] border border-[#6E747C] bg-[#101114] p-2.5 text-[12px] text-[#C3C7CC]">
                  <strong className="text-[#C3C7CC]">Não faz:</strong> {pending.caveat}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {needsTyping && (
            <label className="block">
              <span className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#C3C7CC]">
                Digite ATIVAR para confirmar
              </span>
              <input
                autoFocus
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && canConfirm && void confirm()}
                className="mt-1.5 w-full rounded-[6px] border border-[#6E747C] bg-[#0A0B0D] px-3 py-2 font-mono-data text-[13px] tracking-[0.1em] text-[#E8EAED] outline-none placeholder:text-[#A1A6AD] focus:border-[#e8472a]/60"
                placeholder="ATIVAR"
              />
            </label>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#6E747C] bg-transparent text-[#C3C7CC] hover:bg-white/5 hover:text-[#E8EAED]">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={!canConfirm || busy}
              onClick={(e) => {
                e.preventDefault();
                void confirm();
              }}
              className="bg-[#e8472a] text-[#E8EAED] hover:bg-[#e8472a]/85 disabled:opacity-40"
            >
              {busy ? 'Executando…' : active ? 'Desarmar' : 'Executar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
