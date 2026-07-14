import { type ReactNode } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { useSystemFlags } from '@/hooks/useSystemFlags';

/**
 * Portão de manutenção.
 *
 * Com `maintenance_mode` ligado no O.M.N.I., todo mundo que não é admin cai nesta
 * tela em ~1s (via Realtime), sem deploy e sem reload. Admins seguem navegando —
 * senão vocês não conseguiriam consertar nada nem desligar o modo depois.
 *
 * Honestidade: isto é um portão de APLICAÇÃO, não revogação de sessão. O token
 * do usuário continua válido; quem chamasse a API por fora do app ainda passaria.
 * Para write, quem barra de verdade é o Cofre Somente-Leitura (trigger no banco).
 * Os dois juntos = manutenção real.
 */
export function MaintenanceGate({ children }: { children: ReactNode }) {
  const { internalAccessLevel, loading: authLoading } = useAuth();
  const { isProtocolActive, loading } = useSystemFlags();

  const isAdmin = internalAccessLevel === 'admin';

  // Antes de saber, não bloqueie: uma falha de rede não pode derrubar o app.
  if (loading || authLoading) return <>{children}</>;
  if (!isProtocolActive('maintenance_mode') || isAdmin) return <>{children}</>;

  return (
    <div className="dark flex min-h-screen items-center justify-center bg-[#050505] px-6 text-[#E8EAED]">
      <div className="max-w-[420px] text-center">
        <div className="mx-auto mb-6 flex h-10 w-10 items-center justify-center rounded-full border border-[#e8472a]/40 bg-[#e8472a]/10">
          <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-[#e8472a]" />
        </div>

        <h1 className="font-mono-data text-[13px] font-semibold uppercase tracking-[0.18em] text-[#E8EAED]">
          Manutenção em andamento
        </h1>

        <p className="mt-4 text-[14px] leading-relaxed text-[#C3C7CC]">
          O KLIA HUB está passando por uma manutenção programada. Seus dados estão
          seguros e nada foi perdido — voltamos em instantes.
        </p>

        <p className="mt-6 font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#A1A6AD]">
          Esta página se restaura sozinha
        </p>
      </div>
    </div>
  );
}
