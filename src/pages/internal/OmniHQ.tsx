import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Command,
  Eye,
  Radio,
  ShieldAlert,
  ToggleLeft,
  Users,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/components/AuthProvider';
import { useSystemFlags } from '@/hooks/useSystemFlags';
import { DefconPanel } from '@/components/omni/DefconPanel';
import { KillSwitchGrid } from '@/components/omni/KillSwitchGrid';
import { AuditStream } from '@/components/omni/AuditStream';
import { PresenceMonitor } from '@/components/omni/PresenceMonitor';
import { ShadowPanel } from '@/components/omni/ShadowPanel';
import { VitalsPanel } from '@/components/omni/VitalsPanel';
import { PresenceBeacon } from '@/components/PresenceBeacon';
import {
  OmniCommandPalette,
  useCommandPaletteHotkey,
} from '@/components/omni/OmniCommandPalette';
import { APP_VERSION } from '@/config/changelog';
import logoWhite from '@/assets/logo-klia-white.svg';
import { cn } from '@/lib/utils';

/**
 * O.M.N.I. — Operational Matrix & Nexus Intelligence.
 *
 * A Batcaverna: sempre escura, fora do tema do app. Não é produto, é sala de
 * máquinas — mas é sala de máquinas DA KLIA, então carrega a marca.
 *
 * LAYOUT: a tela é travada em `h-dvh` e NUNCA rola. A página inteira rolando
 * (como estava) é errado num painel de comando: você perde o DEFCON de vista
 * justamente quando desce para ler a auditoria. Aqui, cada painel rola dentro
 * de si mesmo e o comando fica sempre à mão.
 *
 * CONTRASTE: ver `tokens.ts`. Nada abaixo de white/50 carrega texto.
 */

function Panel({
  icon: Icon,
  title,
  hint,
  children,
  className,
  bodyClassName,
}: {
  icon: typeof Radio;
  title: string;
  hint?: string;
  children: ReactNode;
  className?: string;
  /** o corpo é quem rola — nunca a página */
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        'flex min-h-0 flex-col overflow-hidden rounded-[12px] border border-[#2E323A] bg-[#101114]',
        className,
      )}
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-[#2E323A] px-4 py-2.5">
        <Icon className="h-3.5 w-3.5 shrink-0 text-[#C3C7CC]" />
        <h2 className="font-mono-data text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E8EAED]">
          {title}
        </h2>
        {hint && (
          <span className="ml-auto truncate font-mono-data text-[10px] text-[#A1A6AD]">
            {hint}
          </span>
        )}
      </header>
      <div className={cn('min-h-0 flex-1 overflow-y-auto p-4', bodyClassName)}>{children}</div>
    </section>
  );
}

export default function OmniHQ() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { flags, list, loading, error, isProtocolActive, setFlag } = useSystemFlags();
  const [booted, setBooted] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  /** protocolo que a palheta pediu para focar — o painel abre a confirmação */
  const [focusProtocol, setFocusProtocol] = useState<
    'maintenance_mode' | 'read_only_vault' | null
  >(null);

  const maintenance = isProtocolActive('maintenance_mode');
  const vault = isProtocolActive('read_only_vault');
  const armed = maintenance || vault;

  useCommandPaletteHotkey(useCallback(() => setPaletteOpen(true), []));

  useEffect(() => {
    void (supabase.rpc as any)('log_omni_access', {
      context: { path: window.location.pathname, version: APP_VERSION },
    });
    const t = setTimeout(() => setBooted(true), 50);
    return () => clearTimeout(t);
  }, []);

  // Esc sai da sala — desde que não haja nada aberto por cima (a palheta e os
  // diálogos consomem o Esc antes, que é o comportamento correto).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || paletteOpen) return;
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'TEXTAREA'].includes(el.tagName)) return;
      if (document.querySelector('[role="dialog"],[role="alertdialog"]')) return;
      navigate('/internal/dashboard');
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navigate, paletteOpen]);

  const killSwitches = list.filter((f) => f.category === 'kill_switch');
  const offline = killSwitches.filter((f) => !f.enabled).length;

  // O banco não respondeu (migration não aplicada, RLS, rede). Um centro de
  // comando que falha em silêncio é pior que nenhum: você só descobre no
  // incidente, quando aperta o botão e nada acontece.
  const offline_db = !loading && (!!error || list.length === 0);

  return (
    <div className="dark flex h-dvh flex-col overflow-hidden bg-[#050505] text-[#E8EAED]">
      {/* O O.M.N.I. vive fora do InternalLayout, então anuncia a própria presença —
          senão você aparece como "em algum lugar" no seu próprio painel. */}
      <PresenceBeacon />

      <OmniCommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        flags={list}
        onToggle={setFlag}
        onFocusProtocol={setFocusProtocol}
      />

      {/* ── Cabeçalho: aqui mora a marca ─────────────────────────────────── */}
      <header className="relative shrink-0 overflow-hidden border-b border-[#2E323A]">
        {/* Assinatura KLIA: glow da marca + malha de pontos, sem three.js (leve) */}
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(120%_140%_at_18%_0%,rgba(232,71,42,0.16),transparent_58%)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.35] [background-image:radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] [background-size:14px_14px]"
        />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-[#e8472a] via-[#e8472a]/25 to-transparent" />

        <div className="relative flex flex-wrap items-center gap-4 px-4 py-3.5 sm:px-6">
          <img src={logoWhite} alt="KLIA Hub" className="h-5 shrink-0" />

          <div aria-hidden className="h-7 w-px bg-white/15" />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-mono-data text-[16px] font-semibold tracking-[0.2em] text-[#E8EAED] sm:text-[18px]">
                O.M.N.I.
              </h1>
              <span
                aria-hidden
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  armed ? 'animate-pulse bg-[#e8472a]' : 'bg-[#34D399]',
                )}
              />
            </div>
            <p className="truncate font-mono-data text-[9.5px] uppercase tracking-[0.12em] text-[#A1A6AD]">
              Operational Matrix &amp; Nexus Intelligence · v{APP_VERSION}
            </p>
          </div>

          <div className="ml-auto flex items-center gap-2.5">
            {/* O comando é o produto: a palheta precisa se anunciar. */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden shrink-0 items-center gap-2 rounded-[8px] border border-[#6E747C] bg-[#0A0B0D] px-3 py-2 font-mono-data text-[11px] text-[#A1A6AD] transition-colors hover:border-[#7C838B] hover:text-[#E8EAED] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#e8472a]/40 md:flex"
            >
              <Command className="h-3.5 w-3.5" />
              Comandar
              <kbd className="rounded-[4px] border border-[#6E747C] bg-[#16181C] px-1.5 py-[1px] text-[9.5px] text-[#C3C7CC]">
                ⌘K
              </kbd>
            </button>

            <div className="hidden text-right sm:block">
              <p className="font-mono-data text-[11px] text-[#E8EAED]">
                {profile?.full_name || user?.email}
              </p>
              <p className="font-mono-data text-[9.5px] uppercase tracking-[0.12em] text-[#FF7F63]">
                Acesso total
              </p>
            </div>

            <Link
              to="/internal/dashboard"
              className="flex shrink-0 items-center gap-1.5 rounded-[8px] border border-[#6E747C] px-3 py-2 font-mono-data text-[11px] text-[#C3C7CC] transition-colors hover:border-[#7C838B] hover:bg-[#16181C] hover:text-[#E8EAED] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#e8472a]/40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Sair
            </Link>
          </div>
        </div>
      </header>

      {/* ── Faixa de alerta: protocolo armado precisa gritar ──────────────── */}
      {armed && (
        <div className="flex shrink-0 items-center justify-center gap-2 border-b border-[#e8472a]/40 bg-[#e8472a]/15 px-4 py-1.5">
          <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e8472a]" />
          <span className="font-mono-data text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FF7F63]">
            {maintenance && 'Plataforma em manutenção'}
            {maintenance && vault && ' · '}
            {vault && 'Banco congelado'}
          </span>
        </div>
      )}

      {/* O banco não respondeu: diga, não esconda. */}
      {offline_db && (
        <div className="flex shrink-0 items-start gap-2 border-b border-[#FBBF24]/40 bg-[#FBBF24]/10 px-4 py-2 sm:px-6">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 translate-y-[2px] text-[#FBBF24]" />
          <p className="font-mono-data text-[10.5px] leading-relaxed text-[#FBBF24]">
            <strong className="font-semibold">Sem conexão com system_flags.</strong>{' '}
            Os controles abaixo não terão efeito. Aplique a migration
            <code className="mx-1 rounded bg-[#0A0B0D] px-1 py-0.5 text-[#FCD34D]">
              omni_command_center
            </code>
            no Supabase.
            {error && <span className="ml-1 text-[#FBBF24]">({error})</span>}
          </p>
        </div>
      )}

      {/* ── Corpo: NUNCA rola. Cada painel rola dentro de si. ─────────────── */}
      <main
        className={cn(
          'flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3 transition-opacity duration-500 sm:gap-4 sm:p-4',
          booted ? 'opacity-100' : 'opacity-0',
        )}
      >
        {loading ? (
          <p className="py-20 text-center font-mono-data text-[11px] tracking-[0.16em] text-[#C3C7CC]">
            SINCRONIZANDO MATRIZ…
          </p>
        ) : (
          <>
            {/* Vitais: faixa fina no topo, sempre visível */}
            <Panel
              icon={Activity}
              title="Vitais"
              hint="últimas 24 horas"
              className="shrink-0"
              bodyClassName="overflow-visible p-3 sm:p-4"
            >
              <VitalsPanel />
            </Panel>

            {/* Três colunas, cada uma com scroll independente */}
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto lg:grid-cols-12 lg:gap-4 lg:overflow-hidden">
              {/* Comando */}
              <div className="flex min-h-0 flex-col gap-3 lg:col-span-4 lg:gap-4">
                <Panel
                  icon={ShieldAlert}
                  title="DEFCON"
                  hint="afeta todos"
                  className="shrink-0"
                >
                  <DefconPanel
                    flags={flags}
                    onToggle={setFlag}
                    focusKey={focusProtocol}
                    onFocusHandled={() => setFocusProtocol(null)}
                  />
                </Panel>

                <Panel
                  icon={ToggleLeft}
                  title="Kill Switches"
                  hint={offline > 0 ? `${offline} oculto(s)` : 'tudo no ar'}
                  className="min-h-[260px] lg:min-h-0 lg:flex-1"
                >
                  <KillSwitchGrid flags={killSwitches} onToggle={setFlag} />
                </Panel>
              </div>

              {/* Shadow Mode */}
              <Panel
                icon={Eye}
                title="Shadow Mode"
                hint="ver como o cliente vê"
                className="min-h-[320px] lg:col-span-4 lg:min-h-0"
                bodyClassName="p-0 overflow-hidden"
              >
                <ShadowPanel />
              </Panel>

              {/* Observação */}
              <div className="flex min-h-0 flex-col gap-3 lg:col-span-4 lg:gap-4">
                <Panel
                  icon={Users}
                  title="Presença"
                  className="min-h-[200px] lg:min-h-0 lg:flex-[2]"
                >
                  <PresenceMonitor />
                </Panel>

                <Panel
                  icon={Radio}
                  title="Trilha de auditoria"
                  className="min-h-[280px] lg:min-h-0 lg:flex-[3]"
                  bodyClassName="p-0 overflow-hidden"
                >
                  <AuditStream />
                </Panel>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
