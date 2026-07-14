import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useScroll, useSpring } from "framer-motion";
import { ArrowLeft, Shield, FileText, ShieldCheck, LifeBuoy } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { cn } from "@/lib/utils";

/**
 * Shell compartilhado das páginas públicas Legal/Suporte — "modo Batman":
 * sempre dark (classe `dark` re-escopa todos os tokens), com a identidade
 * KLIA (logo, laranja da marca, acentos mono) e scroll próprio — o App prende
 * a viewport em h-[100dvh] overflow-hidden, então cada página precisa ser o
 * próprio contêiner de rolagem.
 *
 * A faixa de pontos é CSS puro (radial-gradient) — evoca o PixelBlast do
 * changelog sem baixar three.js nas páginas públicas.
 */

export type LegalPageKey = "privacy" | "terms" | "rights" | "support";

const MENU: Array<{ key: LegalPageKey; to: string; label: string; icon: React.ElementType }> = [
  { key: "privacy", to: "/politica-de-privacidade", label: "Política de Privacidade", icon: Shield },
  { key: "terms", to: "/termos-de-uso", label: "Termos de Uso", icon: FileText },
  { key: "rights", to: "/direitos-lgpd", label: "Seus Direitos LGPD", icon: ShieldCheck },
  { key: "support", to: "/suporte", label: "Suporte", icon: LifeBuoy },
];

type LegalShellProps = {
  active: LegalPageKey;
  /** âncoras da página atual exibidas no submenu lateral */
  sections?: Array<{ id: string; title: string }>;
  children: React.ReactNode;
};

export function LegalShell({ active, sections = [], children }: LegalShellProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { scrollYProgress } = useScroll({ container: containerRef });
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <div
      ref={containerRef}
      className="dark h-full w-full overflow-y-auto bg-background text-foreground selection:bg-primary/25"
    >
      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-md border-b border-white/[0.06]">
        <motion.div
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary origin-left z-30"
          style={{ scaleX }}
        />
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-14 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/login"))}
            className="justify-self-start flex items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </button>

          <Link to="/login" aria-label="KLIA Hub" className="justify-self-center">
            <BrandLogo className="h-5 w-auto" />
          </Link>

          <span className="justify-self-end font-mono-data text-[10px] font-semibold uppercase tracking-[0.2em] text-primary border border-primary/25 bg-primary/[0.06] rounded-md px-2 py-1">
            Legal
          </span>
        </div>
      </header>

      {/* ── Faixa de pontos da marca ────────────────────────────────────── */}
      <div aria-hidden className="relative h-20 sm:h-24 overflow-hidden bg-[#050505]">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(232,71,42,0.55) 1px, transparent 1.4px), radial-gradient(circle, rgba(232,71,42,0.22) 1px, transparent 1.4px)",
            backgroundSize: "18px 18px, 46px 46px",
            backgroundPosition: "0 0, 9px 13px",
            WebkitMaskImage:
              "radial-gradient(120% 160% at 50% -30%, #000 30%, rgba(0,0,0,0.4) 60%, transparent 100%)",
            maskImage:
              "radial-gradient(120% 160% at 50% -30%, #000 30%, rgba(0,0,0,0.4) 60%, transparent 100%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-b from-transparent to-[hsl(var(--background))]" />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-16 lg:grid lg:grid-cols-[230px_1fr] lg:gap-16">
        {/* ── Sidebar ─────────────────────────────────────────────────────── */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-6 pt-10">
            <div className="space-y-1">
              <p className="font-mono-data text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-4 px-2">
                KLIA Hub · Legal
              </p>

              <div className="space-y-0.5">
                {MENU.map((item) => {
                  const isActive = item.key === active;
                  return (
                    <div key={item.key}>
                      <Link
                        to={item.to}
                        className={cn(
                          "flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[13px] transition-colors",
                          isActive
                            ? "font-medium text-foreground bg-white/[0.06] border border-white/[0.06]"
                            : "text-muted-foreground hover:text-foreground hover:bg-white/[0.03]",
                        )}
                      >
                        <item.icon
                          className={cn("w-3.5 h-3.5 shrink-0", isActive && "text-primary")}
                        />
                        {item.label}
                      </Link>

                      {isActive && sections.length > 0 && (
                        <div className="ml-5 pl-2 border-l border-white/[0.08] py-2 space-y-1">
                          {sections.map((s) => (
                            <a
                              key={s.id}
                              href={`#${s.id}`}
                              className="block px-2 py-1 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
                            >
                              {s.title}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* ── Conteúdo ────────────────────────────────────────────────────── */}
        <main className="min-w-0 pt-10 lg:pt-10">
          {children}

          {/* Footer compartilhado */}
          <div className="mt-20 pt-8 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div className="flex items-center gap-4">
              <BrandLogo className="h-4 w-auto opacity-50" />
              <div className="flex flex-wrap gap-4 text-[12px] text-muted-foreground">
                {MENU.filter((m) => m.key !== active).map((m) => (
                  <Link key={m.key} to={m.to} className="hover:text-foreground transition-colors">
                    {m.label}
                  </Link>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Desenvolvido por{" "}
              <a
                href="https://www.instagram.com/fcs_studio/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                FCS-STUDIO
              </a>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

/** Rótulo do hero (ex.: "Política de Privacidade") com acento da marca. */
export function LegalHeroBadge({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="p-2 bg-primary/10 rounded-lg border border-primary/20 shadow-[0_0_20px_-6px_hsl(var(--primary)/0.5)]">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <span className="font-mono-data text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
        {children}
      </span>
    </div>
  );
}

/** Cabeçalho numerado de seção, no padrão do painel de Novidades. */
export function LegalSectionHeader({
  index,
  title,
  icon: Icon,
}: {
  index: string;
  title: string;
  icon: React.ElementType;
}) {
  return (
    <div className="flex items-center gap-2.5 mb-5">
      <div className="p-1.5 bg-white/[0.04] rounded-md border border-white/[0.08]">
        <Icon className="w-4 h-4 text-muted-foreground" />
      </div>
      <span className="font-mono-data text-[11px] text-primary tabular-nums">{index}.</span>
      <h2 className="text-[13px] font-bold uppercase tracking-[0.1em] text-foreground/80">
        {title}
      </h2>
      <div className="flex-1 h-px bg-gradient-to-r from-white/[0.1] to-transparent ml-1" />
    </div>
  );
}

export const LegalDivider = () => <div className="border-t border-white/[0.05] my-10" />;
