import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowLeft, Eye, Radio, ShieldAlert, ToggleLeft, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { useSystemFlags } from '@/hooks/useSystemFlags';
import { DefconPanel } from '@/components/omni/DefconPanel';
import { KillSwitchGrid } from '@/components/omni/KillSwitchGrid';
import { AuditStream } from '@/components/omni/AuditStream';
import { PresenceMonitor } from '@/components/omni/PresenceMonitor';
import { ShadowPanel } from '@/components/omni/ShadowPanel';
import { VitalsPanel } from '@/components/omni/VitalsPanel';
import { APP_VERSION } from '@/config/changelog';
import { cn } from '@/lib/utils';

/**
 * O.M.N.I. — Operational Matrix & Nexus Intelligence.
 *
 * A Batcaverna. Sempre escura, independente do tema do app: este lugar não é
 * parte do produto, é a sala de máquinas.
 *
 * O que protege esta tela não é a rota secreta — é o Postgres. Ver `OmniGuard`
 * e a migration `omni_command_center`.
 */

function Panel({
  icon: Icon,
  title,
  hint,
  children,
  className,
}: {
  icon: typeof Radio;
  title: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'flex flex-col rounded-[12px] border border-white/[0.08] bg-white/[0.015] p-4 sm:p-5',
        className,
      )}
    >
      <header className="mb-4 flex items-baseline gap-2">
        <Icon className="h-3.5 w-3.5 shrink-0 translate-y-[2px] text-white/35" />
        <h2 className="font-mono-data text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">
          {title}
        </h2>
        {hint && (
          <span className="ml-auto truncate font-mono-data text-[10px] text-white/25">{hint}</span>
        )}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}

export default function OmniHQ() {
  const { user, profile } = useAuth();
  const { flags, list, loading, isProtocolActive, setFlag } = useSystemFlags();
  const [booted, setBooted] = useState(false);

  const maintenance = isProtocolActive('maintenance_mode');
  const vault = isProtocolActive('read_only_vault');
  const alert = maintenance || vault;

  // Entrar aqui deixa rastro. Um admin não pode derrubar a plataforma e negar depois.
  useEffect(() => {
    void supabase.rpc('log_omni_access', {
      context: { path: window.location.pathname, version: APP_VERSION },
    });
    const t = setTimeout(() => setBooted(true), 60);
    return () => clearTimeout(t);
  }, []);

  const killSwitches = list.filter((f) => f.category === 'kill_switch');
  const offline = killSwitches.filter((f) => !f.enabled).length;

  return (
    // `dark` re-escopa os tokens: componentes do design system (dialogs, toasts)
    // vêm com a calibração escura mesmo que o app esteja no tema claro.
    <div className="dark min-h-screen bg-[#050505] text-white">
      {/* Faixa de alerta: se algum protocolo está armado, isso precisa gritar. */}
      {alert && (
        <div className="sticky top-0 z-50 flex items-center justify-center gap-2 border-b border-[#e8472a]/30 bg-[#e8472a]/10 px-4 py-1.5 backdrop-blur">
          <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e8472a]" />
          <span className="font-mono-data text-[10px] uppercase tracking-[0.16em] text-[#e8472a]">
            {maintenance && 'Plataforma em manutenção'}
            {maintenance && vault && ' · '}
            {vault && 'Banco congelado'}
          </span>
        </div>
      )}

      <div
        className={cn(
          'mx-auto max-w-[1400px] px-4 py-6 sm:px-8 sm:py-8 transition-opacity duration-500',
          booted ? 'opacity-100' : 'opacity-0',
        )}
      >
        {/* ── Cabeçalho ────────────────────────────────────────────────────── */}
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-mono-data text-[22px] font-semibold tracking-[0.22em] text-white sm:text-[26px]">
                O.M.N.I.
              </h1>
              <span
                aria-hidden
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  alert ? 'bg-[#e8472a] animate-pulse' : 'bg-emerald-400',
                )}
              />
            </div>
            <p className="mt-1 font-mono-data text-[10px] uppercase tracking-[0.14em] text-white/30">
              Operational Matrix &amp; Nexus Intelligence · v{APP_VERSION}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-mono-data text-[11px] text-white/60">
                {profile?.full_name || user?.email}
              </p>
              <p className="font-mono-data text-[10px] uppercase tracking-[0.12em] text-[#e8472a]/80">
                Acesso total
              </p>
            </div>
            <Link
              to="/internal/dashboard"
              className="flex items-center gap-1.5 rounded-[8px] border border-white/10 px-3 py-2 font-mono-data text-[11px] text-white/50 transition-colors hover:border-white/25 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Sair
            </Link>
          </div>
        </header>

        {loading ? (
          <p className="py-20 text-center font-mono-data text-[11px] tracking-[0.16em] text-white/30">
            SINCRONIZANDO MATRIZ…
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Vitais primeiro: é o que se olha ao entrar na sala. */}
            <Panel
              icon={Activity}
              title="Vitais"
              hint="últimas 24 horas"
              className="lg:col-span-3"
            >
              <VitalsPanel />
            </Panel>

            {/* Coluna esquerda: comandos */}
            <div className="flex flex-col gap-4 lg:col-span-2">
              <Panel
                icon={ShieldAlert}
                title="DEFCON"
                hint="afeta a plataforma inteira"
              >
                <DefconPanel flags={flags} onToggle={setFlag} />
              </Panel>

              <Panel
                icon={ToggleLeft}
                title="Kill Switches"
                hint={offline > 0 ? `${offline} módulo(s) oculto(s)` : 'tudo no ar'}
              >
                <KillSwitchGrid flags={killSwitches} onToggle={setFlag} />
              </Panel>

              <Panel
                icon={Eye}
                title="Shadow Mode"
                hint="ver o portal como o cliente vê"
                className="min-h-[320px]"
              >
                <ShadowPanel />
              </Panel>
            </div>

            {/* Coluna direita: observação */}
            <div className="flex flex-col gap-4">
              <Panel icon={Users} title="Presença" className="min-h-[240px]">
                <PresenceMonitor />
              </Panel>

              <Panel
                icon={Radio}
                title="Trilha de auditoria"
                className="min-h-[380px] lg:flex-1"
              >
                <AuditStream />
              </Panel>
            </div>
          </div>
        )}

        <footer className="mt-6 border-t border-white/[0.06] pt-4">
          <p className="font-mono-data text-[10px] leading-relaxed text-white/20">
            Toda ação aqui é registrada em audit_logs com seu ID. Os controles são
            validados no banco: a RLS recusa qualquer escrita de quem não é admin —
            esta tela não tem poder próprio, ela só pede.
          </p>
        </footer>
      </div>
    </div>
  );
}
