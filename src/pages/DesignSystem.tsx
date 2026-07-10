import { useState, useEffect, useRef, useCallback } from 'react';
import { useTheme } from 'next-themes';
import { motion, useInView } from 'framer-motion';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/StatusBadge';
import {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';
import {
  Sun, Moon, Settings, CheckCircle2, AlertTriangle, XCircle, Info, Ban,
  Play, Search,
} from 'lucide-react';
import { GuidelineCard } from '@/components/ds/GuidelineCard';

/* ─── Section Config ─────────────────────────────── */
const SECTIONS = [
  { id: 'filosofia', label: 'Filosofia', num: '01' },
  { id: 'cores', label: 'Cores', num: '02' },
  { id: 'tipografia', label: 'Tipografia', num: '03' },
  { id: 'espacamento', label: 'Espaçamento', num: '04' },
  { id: 'sombras', label: 'Sombras', num: '05' },
  { id: 'componentes', label: 'Componentes', num: '06' },
  { id: 'acessibilidade', label: 'Acessibilidade', num: '07' },
  { id: 'animacoes', label: 'Animações', num: '08' },
  { id: 'antipatterns', label: 'Anti-patterns', num: '09' },
  { id: 'diretrizes', label: 'Diretrizes', num: '10' },
] as const;

/* ─── Color Swatches ─────────────────────────────── */
const COLOR_GROUPS = [
  {
    title: 'Base',
    swatches: [
      { token: '--background', label: 'Background', light: '224 14% 94%', dark: '228 16% 6%' },
      { token: '--foreground', label: 'Foreground', light: '222 14% 16%', dark: '210 20% 93%' },
      { token: '--card', label: 'Card', light: '0 0% 100%', dark: '226 14% 12%' },
      { token: '--popover', label: 'Popover', light: '0 0% 100%', dark: '226 14% 15%' },
      { token: '--muted', label: 'Muted', light: '218 16% 86%', dark: '226 12% 18%' },
      { token: '--accent', label: 'Accent', light: '220 14% 97%', dark: '226 14% 22%' },
      { token: '--border', label: 'Border', light: '218 16% 86%', dark: '226 12% 20%' },
      { token: '--input', label: 'Input', light: '218 16% 86%', dark: '226 12% 18%' },
      { token: '--ring', label: 'Ring', light: '8 81% 53%', dark: '8 81% 58%' },
    ],
  },
  {
    title: 'Brand',
    swatches: [
      { token: '--primary', label: 'Laranja KL', light: '8 81% 53%', dark: '8 81% 58%' },
      { token: '--secondary', label: 'Secondary', light: '220 14% 97%', dark: '226 14% 16%' },
      { token: '--destructive', label: 'Destructive', light: '0 72% 51%', dark: '0 62% 52%' },
    ],
  },
  {
    title: 'Navy (Sidebar)',
    swatches: [
      { token: '--navy', label: 'Navy', light: '220 45% 15%', dark: '220 45% 15%' },
      { token: '--navy-hover', label: 'Navy Hover', light: '220 40% 20%', dark: '220 40% 20%' },
      { token: '--navy-active', label: 'Navy Active', light: '220 38% 24%', dark: '220 38% 24%' },
      { token: '--navy-light', label: 'Navy Light', light: '220 36% 28%', dark: '220 36% 28%' },
    ],
    forceDark: true,
  },
  {
    title: 'Status Semânticos',
    swatches: [
      { token: '--status-success', label: 'Success', light: '142 71% 45%', dark: '142 71% 45%', icon: CheckCircle2 },
      { token: '--status-warning', label: 'Warning', light: '38 92% 50%', dark: '38 92% 50%', icon: AlertTriangle },
      { token: '--status-error', label: 'Error', light: '0 84% 60%', dark: '0 84% 60%', icon: XCircle },
      { token: '--status-info', label: 'Info', light: '217 91% 60%', dark: '217 91% 60%', icon: Info },
      { token: '--status-lost', label: 'Lost', light: '0 72% 45%', dark: '0 72% 58%', icon: Ban },
    ],
  },
  {
    title: 'Charts',
    swatches: [
      { token: '--chart-1', label: 'Chart 1', light: '8 81% 53%', dark: '8 81% 58%' },
      { token: '--chart-2', label: 'Chart 2', light: '160 60% 45%', dark: '160 60% 55%' },
      { token: '--chart-3', label: 'Chart 3', light: '220 45% 15%', dark: '226 80% 45%' },
      { token: '--chart-4', label: 'Chart 4', light: '217 72% 56%', dark: '226 70% 58%' },
      { token: '--chart-5', label: 'Chart 5', light: '38 92% 50%', dark: '38 85% 50%' },
    ],
  },
];

/* ─── Typography Samples ─────────────────────────── */
const TYPO_SAMPLES = [
  { label: 'Display', text: 'The quick brown fox', classes: 'text-6xl font-semibold tracking-[-0.04em]', code: 'text-6xl font-semibold tracking-[-0.04em]' },
  { label: 'Title', text: 'The quick brown fox', classes: 'text-3xl font-semibold tracking-[-0.02em]', code: 'text-3xl font-semibold tracking-[-0.02em]' },
  { label: 'Heading', text: 'The quick brown fox', classes: 'text-xl font-semibold', code: 'text-xl font-semibold' },
  { label: 'Body', text: 'The quick brown fox jumps over the lazy dog', classes: 'text-base', code: 'text-base' },
  { label: 'Small', text: 'The quick brown fox', classes: 'text-sm', code: 'text-sm' },
  { label: 'Label', text: 'THE QUICK BROWN FOX', classes: 'text-xs uppercase tracking-[0.08em]', code: 'text-xs uppercase tracking-[0.08em]' },
];

/* ─── Spacing ─────────────────────────────────────── */
const SPACINGS = [
  { label: 'xs', value: 8 },
  { label: 'sm', value: 16 },
  { label: 'md', value: 24 },
  { label: 'lg', value: 32 },
];
const RADII = [
  { label: 'sm', value: '4px', px: 4 },
  { label: 'md', value: '6px', px: 6 },
  { label: 'lg', value: '8px', px: 8 },
  { label: 'panel', value: '12px', px: 12 },
];

/* ─── Anti-patterns ──────────────────────────────── */
const ANTIPATTERNS = [
  {
    title: 'Animações staggered',
    wrong: 'Cards aparecendo sequencialmente com delays',
    right: 'Cards aparecendo todos juntos',
  },
  {
    title: 'Ícones gigantes',
    wrong: 'Ícone decorativo de 64px num card',
    right: 'Ícone de 16px ao lado do título',
  },
  {
    title: 'Layout centralizado',
    wrong: 'Header com text-center',
    right: 'Header com text-left',
  },
  {
    title: 'Hover-lift',
    wrong: 'Card sobe 4px no hover',
    right: 'Card ganha shadow upgrade',
  },
  {
    title: 'Blurs decorativos',
    wrong: 'Dois separadores em sequência',
    right: 'Apenas um separador',
  },
];

/* ─── Helpers ────────────────────────────────────── */
function SectionHeader({ num, title, count, description }: { num: string; title: string; count?: string; description: string }) {
  return (
    <div className="mt-32 first:mt-0">
      <div className="flex items-baseline justify-between">
        <div className="flex items-baseline gap-3">
          <span className="font-mono-data text-xs text-muted-foreground">[ {num} ]</span>
          <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-foreground">{title}</h2>
        </div>
        {count && <span className="font-mono-data text-xs text-muted-foreground">{count}</span>}
      </div>
      <div className="border-t border-border mt-3 pt-3">
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function ColorSwatch({ token, label, hsl, forceDark, icon: Icon }: { token: string; label: string; hsl: string; forceDark?: boolean; icon?: any }) {
  const copy = () => {
    navigator.clipboard.writeText(`hsl(var(${token}))`);
    toast.success(`Copiado: ${token}`, { duration: 2000, position: 'bottom-right' });
  };
  return (
    <div
      className="cursor-copy border border-border rounded-md overflow-hidden group"
      onClick={copy}
    >
      <div
        className={cn("h-24 relative", forceDark && "dark")}
        style={{ backgroundColor: `hsl(${hsl})` }}
      >
        {Icon && <Icon className="absolute top-2 right-2 h-4 w-4 text-white/80" />}
      </div>
      <div className="p-2.5 bg-card">
        <p className="font-mono-data text-xs text-foreground">{token}</p>
        <p className="text-[10px] text-muted-foreground mt-0.5">{hsl}</p>
        <p className="text-xs text-foreground/70 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

/* ─── Animated Counter ───────────────────────────── */
function AnimatedCounter() {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const [val, setVal] = useState(0);
  const target = 6600000;

  useEffect(() => {
    if (!isInView) return;
    const duration = 2000;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out quad
      const eased = 1 - (1 - progress) * (1 - progress);
      setVal(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [isInView]);

  return (
    <span ref={ref} className="font-mono-data tabular-nums text-3xl font-semibold text-foreground">
      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)}
    </span>
  );
}

/* ─── Chart Demo Bars ────────────────────────────── */
const CHART_DATA = [
  { label: 'Lotus', pct: 45, color: 'hsl(var(--chart-1))' },
  { label: 'Evvo', pct: 32, color: 'hsl(var(--chart-2))' },
  { label: 'Outros', pct: 15, color: 'hsl(var(--chart-3))' },
  { label: 'Diversos', pct: 8, color: 'hsl(var(--chart-4))' },
];

/* ════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════ */
const DesignSystem = () => {
  const { theme, setTheme } = useTheme();
  const [activeSection, setActiveSection] = useState('filosofia');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Animation demo states
  const [fadeKey, setFadeKey] = useState(0);
  const [shakeActive, setShakeActive] = useState(false);

  // Scroll progress
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(h > 0 ? window.scrollY / h : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // IntersectionObserver for active section
  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    SECTIONS.forEach(s => {
      const el = document.getElementById(s.id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActiveSection(s.id); },
        { rootMargin: '-80px 0px -60% 0px', threshold: 0 },
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach(o => o.disconnect());
  }, []);

  // Cmd+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCmdOpen(o => !o);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const scrollTo = (id: string) => {
    setCmdOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const today = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date());

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Scroll progress bar */}
      <div className="fixed top-0 left-0 z-modal h-[2px] bg-primary transition-all duration-75" style={{ width: `${scrollProgress * 100}%` }} />

      {/* TopBar */}
      <header className="fixed top-0 left-0 right-0 z-sticky h-16 bg-card/80 backdrop-blur-[12px] border-b border-border flex items-center px-6 justify-between">
        <div className="flex items-center gap-3">
          <span className="text-lg font-semibold text-foreground tracking-tight">KL</span>
          <span className="font-mono-data text-xs text-muted-foreground">Design System</span>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="text-[10px] font-mono-data">
            v1.0 · {today}
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {/* Layout */}
      <div className="flex pt-16">
        {/* SideNav */}
        <nav className="hidden lg:block w-[220px] shrink-0 sticky top-16 h-[calc(100vh-64px)] overflow-y-auto py-8 px-4 border-r border-border">
          <div className="space-y-1">
            {SECTIONS.map(s => (
              <button
                key={s.id}
                onClick={() => scrollTo(s.id)}
                className={cn(
                  'w-full text-left text-sm py-1.5 px-3 rounded-md transition-colors relative',
                  activeSection === s.id
                    ? 'text-foreground font-medium before:absolute before:left-0 before:top-1 before:bottom-1 before:w-[2px] before:bg-primary before:rounded-full'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </nav>

        {/* Content */}
        <main className="flex-1 max-w-[980px] mx-auto px-6 lg:px-12 py-16 pb-32">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15, ease: 'easeOut' }}>
            {/* ═══ 1. HERO / FILOSOFIA ═══ */}
            <section id="filosofia" className="scroll-mt-20 py-24">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-6">KL Control · Design System</p>
              <h1 className="text-6xl font-semibold tracking-[-0.04em] leading-[0.95] text-foreground">
                Clareza operacional<br />em tempo real.
              </h1>
              <p className="text-lg text-muted-foreground max-w-[560px] leading-relaxed mt-8">
                Interface de painel operacional de alta gama inspirada em Apple, Linear e Stripe. Rejeita padrões genéricos de templates SaaS.
              </p>
              <p className="font-mono-data text-sm text-muted-foreground mt-6">
                ▸ 47 tokens · 12 componentes · 2 temas
              </p>
            </section>

            {/* Divider with diamond */}
            <div className="relative h-px bg-border my-0">
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-primary rotate-45" />
            </div>

            {/* ═══ 2. CORES ═══ */}
            <section id="cores" className="scroll-mt-20">
              <SectionHeader num="02" title="Cores" count="47 tokens" description="Sistema HSL com tema duplo e hierarquia de profundidade em 4 camadas no dark mode." />

              {/* 2.1 Light & Dark depth */}
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground mt-10 mb-4">Hierarquia de Profundidade</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Light */}
                <div className="rounded-md border border-border p-5" style={{ backgroundColor: 'hsl(224,14%,94%)' }}>
                  <p className="font-mono-data text-[10px] uppercase text-muted-foreground mb-3">Light Mode</p>
                  <div className="rounded-md p-4" style={{ backgroundColor: 'hsl(0,0%,100%)' }}>
                    <p className="font-mono-data text-[10px] text-muted-foreground">--card · 0 0% 100%</p>
                    <div className="rounded-md p-3 mt-2" style={{ backgroundColor: 'hsl(218,16%,86%)' }}>
                      <p className="font-mono-data text-[10px] text-muted-foreground">--muted</p>
                      <div className="rounded-md p-2 mt-2" style={{ backgroundColor: 'hsl(220,14%,97%)' }}>
                        <p className="font-mono-data text-[10px] text-muted-foreground">--accent</p>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Dark - forced */}
                <div className="dark rounded-md border border-border p-5" style={{ backgroundColor: 'hsl(228,16%,6%)' }}>
                  <p className="font-mono-data text-[10px] uppercase" style={{ color: 'hsl(215,14%,55%)' }}>Dark Mode</p>
                  <div className="rounded-md p-4 mt-3" style={{ backgroundColor: 'hsl(226,14%,12%)' }}>
                    <p className="font-mono-data text-[10px]" style={{ color: 'hsl(215,14%,55%)' }}>--card · 226 14% 12%</p>
                    <div className="rounded-md p-3 mt-2" style={{ backgroundColor: 'hsl(226,12%,18%)' }}>
                      <p className="font-mono-data text-[10px]" style={{ color: 'hsl(215,14%,55%)' }}>--muted · 18%</p>
                      <div className="rounded-md p-2 mt-2" style={{ backgroundColor: 'hsl(226,14%,22%)' }}>
                        <p className="font-mono-data text-[10px]" style={{ color: 'hsl(215,14%,55%)' }}>--accent · 22%</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2.2 Swatch grid */}
              {COLOR_GROUPS.map(group => (
                <div key={group.title} className="mt-10">
                  <h3 className="text-xs uppercase tracking-wider text-muted-foreground mb-4">{group.title}</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {group.swatches.map(s => (
                      <ColorSwatch
                        key={s.token}
                        token={s.token}
                        label={s.label}
                        hsl={theme === 'dark' ? s.dark : s.light}
                        forceDark={group.forceDark}
                        icon={(s as any).icon}
                      />
                    ))}
                  </div>
                </div>
              ))}

              {/* 2.3 Charts in action */}
              <div className="mt-10 panel p-5">
                <p className="text-sm font-medium text-foreground mb-4">Distribuição por categoria</p>
                <div className="space-y-3">
                  {CHART_DATA.map(d => (
                    <div key={d.label} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-16 text-right font-mono-data">{d.label}</span>
                      <div className="flex-1 h-5 bg-secondary rounded-sm overflow-hidden">
                        <div className="h-full rounded-sm" style={{ width: `${d.pct}%`, backgroundColor: d.color }} />
                      </div>
                      <span className="font-mono-data text-xs text-muted-foreground w-10 text-right">{d.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* ═══ 3. TIPOGRAFIA ═══ */}
            <section id="tipografia" className="scroll-mt-20">
              <SectionHeader num="03" title="Tipografia" count="7 estilos" description="Hierarquia tipográfica com font-display para UI e font-mono-data para dados numéricos." />
              <div className="mt-10 space-y-10">
                {TYPO_SAMPLES.map(t => (
                  <div key={t.label} className="flex items-start gap-6">
                    <span className="text-xs text-muted-foreground w-20 pt-1 shrink-0">{t.label}</span>
                    <div className="flex-1">
                      <p className={cn('text-foreground', t.classes)}>{t.text}</p>
                      <p className="font-mono-data text-[11px] text-muted-foreground/70 mt-1">{t.code}</p>
                    </div>
                  </div>
                ))}
                {/* Mono Data animated */}
                <div className="flex items-start gap-6">
                  <span className="text-xs text-muted-foreground w-20 pt-1 shrink-0">Mono Data</span>
                  <div className="flex-1">
                    <AnimatedCounter />
                    <p className="font-mono-data text-[11px] text-muted-foreground/70 mt-1">font-mono-data tabular-nums</p>
                  </div>
                </div>
              </div>
            </section>

            {/* ═══ 4. ESPAÇAMENTO ═══ */}
            <section id="espacamento" className="scroll-mt-20">
              <SectionHeader num="04" title="Espaçamento" count="4 tokens" description="Escala de 8px. Consistente em todo o sistema." />
              <div className="mt-10 space-y-3">
                {SPACINGS.map(s => (
                  <div key={s.label} className="flex items-center gap-4">
                    <span className="font-mono-data text-xs text-muted-foreground w-8">{s.label}</span>
                    <div
                      className="h-10 sm:h-8 rounded-sm bg-primary/15 border border-primary/30"
                      style={{ width: `${s.value * 3}px` }}
                    />
                    <span className="font-mono-data text-xs text-muted-foreground">{s.value}px</span>
                  </div>
                ))}
              </div>

              {/* Spacing example */}
              <div className="mt-8 border border-dashed border-primary/30 rounded-md p-6 relative">
                <span className="absolute top-1 left-2 font-mono-data text-[10px] text-primary/60">px-md (24px)</span>
                <span className="absolute bottom-1 left-2 font-mono-data text-[10px] text-primary/60">py-md (24px)</span>
                <div className="panel p-4">
                  <p className="text-sm text-foreground">Conteúdo do card</p>
                </div>
              </div>

              {/* Border radius */}
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground mt-10 mb-4">Border Radius</h3>
              <div className="flex gap-5">
                {RADII.map(r => (
                  <div key={r.label} className="text-center">
                    <div
                      className="w-10 h-10 bg-primary/15 border border-primary/30"
                      style={{ borderRadius: r.value }}
                    />
                    <p className="font-mono-data text-[10px] text-muted-foreground mt-2">{r.label}</p>
                    <p className="font-mono-data text-[10px] text-muted-foreground/60">{r.value}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* ═══ 5. SOMBRAS ═══ */}
            <section id="sombras" className="scroll-mt-20">
              <SectionHeader num="05" title="Sombras" count="4 variantes" description="Sombras sutis que criam profundidade sem dramaticidade." />
              <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-6 bg-muted/50 p-8 rounded-md">
                {[
                  { label: 'none', shadow: 'none' },
                  { label: 'card', shadow: '0 1px 2px rgba(0,0,0,0.04), 0 1px 3px rgba(0,0,0,0.03)' },
                  { label: 'card-hover', shadow: '0 4px 12px rgba(0,0,0,0.07), 0 1px 3px rgba(0,0,0,0.04)' },
                ].map(s => (
                  <div key={s.label} className="flex flex-col items-center">
                    <div
                      className="w-[120px] h-[120px] bg-card rounded-md border border-border"
                      style={{ boxShadow: s.shadow }}
                    />
                    <p className="font-mono-data text-[10px] text-muted-foreground mt-3">{s.label}</p>
                  </div>
                ))}
                {/* Dark variant */}
                <div className="flex flex-col items-center">
                  <div className="dark">
                    <div
                      className="w-[120px] h-[120px] rounded-md border"
                      style={{
                        backgroundColor: 'hsl(226,14%,12%)',
                        borderColor: 'hsl(226,12%,20%)',
                        boxShadow: '0 2px 8px hsla(228,40%,2%,0.7), 0 0 0 1px hsla(226,20%,24%,0.25)',
                      }}
                    />
                  </div>
                  <p className="font-mono-data text-[10px] text-muted-foreground mt-3">dark card</p>
                </div>
              </div>
            </section>

            {/* ═══ 6. COMPONENTES ═══ */}
            <section id="componentes" className="scroll-mt-20">
              <SectionHeader num="06" title="Componentes" count="5 grupos" description="Componentes construídos sobre os tokens. Cada um é renderizado real - sem mockups." />

              {/* 6.1 Buttons */}
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground mt-10 mb-4">Button</h3>
              <p className="font-mono-data text-[10px] text-muted-foreground/60 mb-4">src/components/ui/button.tsx</p>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="text-left" />
                      <th className="text-left">sm</th>
                      <th className="text-left">default</th>
                      <th className="text-left">lg</th>
                      <th className="text-left">icon</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'] as const).map(variant => (
                      <tr key={variant}>
                        <td className="font-mono-data text-xs text-muted-foreground py-2 pr-4">{variant}</td>
                        <td className="py-2 pr-3"><Button variant={variant} size="sm">Btn</Button></td>
                        <td className="py-2 pr-3"><Button variant={variant}>Btn</Button></td>
                        <td className="py-2 pr-3"><Button variant={variant} size="lg">Btn</Button></td>
                        <td className="py-2"><Button variant={variant} size="icon"><Settings className="h-4 w-4" /></Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 6.2 Card / .panel */}
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground mt-10 mb-4">Card (.panel)</h3>
              <p className="font-mono-data text-[10px] text-muted-foreground/60 mb-4">src/components/ui/card.tsx</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="panel p-5 h-32" />
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Título do Card</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">Conteúdo descritivo do card com informações relevantes.</p>
                  </CardContent>
                </Card>
                <div className="panel p-5">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Orçamento Total</p>
                  <p className="font-mono-data text-3xl font-semibold text-foreground">R$ 6.600.000,00</p>
                  <p className="text-xs text-muted-foreground mt-1">3 projetos ativos</p>
                </div>
              </div>

              {/* 6.3 Input */}
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground mt-10 mb-4">Input</h3>
              <p className="font-mono-data text-[10px] text-muted-foreground/60 mb-4">src/components/ui/input.tsx</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl">
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1.5 uppercase tracking-wider">Normal</p>
                  <Input placeholder="Buscar..." />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1.5 uppercase tracking-wider">Focused</p>
                  <Input placeholder="Buscar..." className="ring-[3px] ring-ring/50" />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1.5 uppercase tracking-wider">Disabled</p>
                  <Input placeholder="Buscar..." disabled />
                </div>
              </div>

              {/* 6.4 StatusBadge */}
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground mt-10 mb-4">StatusBadge</h3>
              <p className="font-mono-data text-[10px] text-muted-foreground/60 mb-4">src/components/StatusBadge.tsx</p>
              <div className="flex flex-wrap gap-2">
                {(['active', 'cooling', 'risk', 'lost', 'completed', 'paused', 'pending', 'in_progress', 'blocked', 'approved', 'paid'] as const).map(s => (
                  <StatusBadge key={s} status={s} />
                ))}
              </div>

              {/* 6.5 Superfície canônica */}
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground mt-10 mb-4">Superfície</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="panel p-5">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">.panel</p>
                  <p className="text-sm text-foreground">Única superfície de card. Sombra tokenizada, adapta ao dark.</p>
                </div>
                <div className="rounded-[6px] border border-dashed border-border p-5">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Removidas</p>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-mono-data">.glass</span>, <span className="font-mono-data">.glass-strong</span> e{' '}
                    <span className="font-mono-data">.gradient-primary</span> — veto do PRD §9.
                  </p>
                </div>
              </div>
            </section>

            {/* ═══ 7. ACESSIBILIDADE ═══ */}
            <section id="acessibilidade" className="scroll-mt-20">
              <SectionHeader num="07" title="Acessibilidade" count="1 conceito" description="Garantindo que a interface funcione para todos os perfis de usuários." />
              <div className="mt-10 space-y-6">
                <GuidelineCard
                  id="7.1"
                  title="Acessibilidade como qualidade de uso diário"
                  content={{
                    what: 'Não é "uma seção separada para deficientes" — é a garantia de que a ferramenta funciona para qualquer forma de uso: teclado (usuários avançados que não tocam no mouse), leitores de tela, baixa visão, e mouse impreciso (hit-area mínima).',
                    how: 'Contraste mínimo AA (4.5:1 texto normal, 3:1 ícones/UI) — testado com ferramenta, não estimado. Foco visível ( :focus-visible com ring de 3px) nunca removido, só estilizado. Toda ação com aria-* correto. Hit-area mínima 32×32px.',
                    why: 'Em uma ferramenta de uso intenso, usuários avançados navegam por teclado por velocidade — um operador que usa o KL Control 8h/dia vai aprender atalhos. Se o foco visível for removido "porque é feio", esses usuários ficam sem saber onde estão na tela. Contraste insuficiente em texto muted é o erro de a11y mais comum em design systems "elegantes" — ilegível sob luz de escritório ou monitor mal calibrado.'
                  }}
                  alert={{
                    type: 'warning',
                    text: <>O botão primário laranja (texto branco sobre <code className="bg-orange-500/20 px-1 rounded">14 84% 45%</code>) tem contraste calculado em ~4.68:1 — passa o AA mas com margem mínima. Qualquer ajuste de anti-aliasing pode levar abaixo do limite — ver Apêndice item 6.</>
                  }}
                  defaultExpanded={false}
                />
              </div>
            </section>

            {/* ═══ 8. ANIMAÇÕES ═══ */}
            <section id="animacoes" className="scroll-mt-20">
              <SectionHeader num="08" title="Animações" count="3 keyframes" description="Movimento restrito e funcional. Cada animação tem um propósito claro." />
              <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Fade-in */}
                <div className="panel p-5 flex flex-col items-start gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">fade-in</p>
                    <p className="font-mono-data text-[10px] text-muted-foreground">0.15s ease-out</p>
                  </div>
                  <div className="h-12 flex items-center">
                    <div key={fadeKey} className="animate-fade-in bg-primary/15 border border-primary/30 rounded-md px-4 py-2 text-sm text-foreground">
                      Elemento
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setFadeKey(k => k + 1)}>
                    <Play className="h-3 w-3" /> Disparar
                  </Button>
                </div>

                {/* Shake */}
                <div className="panel p-5 flex flex-col items-start gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">shake</p>
                    <p className="font-mono-data text-[10px] text-muted-foreground">0.5s ease-in-out</p>
                  </div>
                  <div className="h-12 flex items-center w-full">
                    <Input
                      placeholder="Erro de validação"
                      className={cn(
                        'border-destructive text-destructive',
                        shakeActive && 'animate-shake',
                      )}
                      readOnly
                      onAnimationEnd={() => setShakeActive(false)}
                    />
                  </div>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShakeActive(true)}>
                    <Play className="h-3 w-3" /> Disparar
                  </Button>
                </div>

                {/* Shimmer */}
                <div className="panel p-5 flex flex-col items-start gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">shimmer</p>
                    <p className="font-mono-data text-[10px] text-muted-foreground">loading skeleton</p>
                  </div>
                  <div className="h-12 flex items-center w-full">
                    <div className="w-full space-y-2">
                      <div className="h-3 rounded-sm bg-muted relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-foreground/5 to-transparent" style={{ animation: 'shimmer 1.5s infinite' }} />
                      </div>
                      <div className="h-3 w-2/3 rounded-sm bg-muted relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-foreground/5 to-transparent" style={{ animation: 'shimmer 1.5s infinite 0.2s' }} />
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] text-muted-foreground italic">(sempre ativo)</span>
                </div>
              </div>
            </section>

            {/* ═══ 9. ANTI-PATTERNS ═══ */}
            <section id="antipatterns" className="scroll-mt-20">
              <SectionHeader num="09" title="Anti-patterns" count="5 proibidos" description="O que NÃO fazer. Cada padrão abaixo viola a filosofia do sistema e está banido do projeto." />
              <div className="mt-10 space-y-4">
                {ANTIPATTERNS.map((ap, i) => (
                  <AntiPatternCard key={i} {...ap} index={i} />
                ))}
              </div>
            </section>

            {/* ═══ 10. DIRETRIZES ═══ */}
            <section id="diretrizes" className="scroll-mt-20">
              <SectionHeader num="10" title="Diretrizes & Governança" count="3 conceitos" description="Regras rigorosas para a evolução do sistema e qualidade de uso diário." />
              <div className="mt-10 space-y-6">
                <GuidelineCard
                  id="10.1"
                  title="Por que protocolos antes e depois de gerar"
                  content={{
                    what: "Dois checklists — um que a IA (Lovable) responde antes de gerar (o que vai usar, o que não pode inventar) e um que responde depois (o que pode ter saído do padrão).",
                    how: 'O protocolo "antes" obriga a declarar o plano (quais componentes, tokens, estados) antes de escrever código. O protocolo "depois" é uma auto-revisão adversarial — a IA procura ativamente pelos próprios erros mais comuns (cor hardcoded, radius errado, componente duplicado).',
                    why: 'IAs generativas tendem a "resolver o problema na frente" sem considerar o sistema como um todo — se o componente que precisam não existe, a tendência é criar um novo em vez de adaptar um existente. A autocorreção funciona melhor como segunda passada separada. A "Regra anti-desvio" (saída inválida = refazer) é o que dá dentes ao processo.'
                  }}
                />

                <GuidelineCard
                  id="10.2"
                  title="A regra do Laranja KL"
                  content={{
                    what: 'O laranja KL (Primary) é assinatura, não preenchimento. Ele serve para guiar o olho para o que é absolutamente essencial na tela, não para pintar fundos.',
                    how: 'Usar exclusivamente para: CTA crítico (Aprovar, Salvar), active indicator em navegação principal, badge de pendência e estados selecionados quando semânticos.',
                    why: 'Em um sistema denso de engenharia, a atenção do operador é o recurso mais escasso. Se tudo é laranja, nada é KL. O uso exagerado destrói a hierarquia visual e causa fadiga. Evite em botões comuns, cards e banners decorativos.'
                  }}
                  defaultExpanded={false}
                />

                <GuidelineCard
                  id="10.3"
                  title="Veto permanente Anti-AI"
                  content={{
                    what: 'A proibição estrita de "estética de template moderno" ou "UI de startup AI". Proibidos: gradientes, glow, blobs, neon, glassmorphism decorativo e sombras gigantes.',
                    how: 'Passe o "Teste de uso real". A tela aguenta o uso de alguém que a abre 40 vezes por dia? Aplique as 7 perguntas de veto (ex: É software real ou template?). Em caso de dúvida, opte pela sobriedade e densidade útil.',
                    why: 'O KL Control é uma ferramenta operacional de engenharia elétrica, não uma landing page. Em um conflito entre "parecer moderno" e "parecer produto sério", a escolha é sempre produto sério. Elementos puramente decorativos atrapalham a escaneabilidade.'
                  }}
                  alert={{
                    type: 'info',
                    text: 'Qualquer tela ou componente que não passar no filtro "Anti-AI" deve ser imediatamente rejeitado e refeito usando apenas os primitivos canônicos (cores flat, radius 6px, stroke limpo).'
                  }}
                  defaultExpanded={false}
                />
              </div>
            </section>

            {/* Footer */}
            <div className="mt-32 border-t border-border pt-8 pb-16">
              <p className="text-xs text-muted-foreground">KL Control · Design System · v1.0</p>
              <p className="text-xs text-muted-foreground mt-1">Construído com clareza operacional em mente.</p>
            </div>
          </motion.div>
        </main>
      </div>

      {/* Command Palette */}
      <CommandDialog open={cmdOpen} onOpenChange={setCmdOpen}>
        <CommandInput placeholder="Ir para seção..." />
        <CommandList>
          <CommandGroup heading="Seções">
            {SECTIONS.map(s => (
              <CommandItem key={s.id} onSelect={() => scrollTo(s.id)}>
                <span className="font-mono-data text-xs text-muted-foreground mr-2">{s.num}</span>
                {s.label}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
};

/* ─── Anti-pattern Card ──────────────────────────── */
function AntiPatternCard({ title, wrong, right, index }: { title: string; wrong: string; right: string; index: number }) {
  const [staggerDemo, setStaggerDemo] = useState(false);

  return (
    <div className="grid grid-cols-2 rounded-md overflow-hidden border border-border">
      {/* Wrong */}
      <div className="p-5 bg-card border-r border-border relative">
        <div className="absolute top-0 left-0 w-1 h-full bg-destructive/40" />
        <p className="text-xs font-semibold text-destructive mb-2 flex items-center gap-1.5">
          <XCircle className="h-3.5 w-3.5" /> ERRADO
        </p>
        <p className="text-sm text-foreground mb-3">{title}</p>

        {/* Interactive demos */}
        {index === 0 && (
          <div className="flex gap-2">
            {[0, 1, 2].map(j => (
              <div
                key={j}
                className="w-16 h-10 rounded-sm bg-muted border border-border"
                style={{
                  opacity: staggerDemo ? 1 : 0.3,
                  transition: `opacity 0.3s ease ${j * 0.2}s`,
                }}
              />
            ))}
            <Button variant="ghost" size="sm" className="ml-2 text-[10px]" onClick={() => { setStaggerDemo(false); setTimeout(() => setStaggerDemo(true), 50); }}>
              <Play className="h-3 w-3" />
            </Button>
          </div>
        )}
        {index === 1 && (
          <div className="panel p-4 flex items-center justify-center">
            <Settings className="h-16 w-16 text-muted-foreground/30" />
          </div>
        )}
        {index === 2 && (
          <div className="text-center">
            <p className="text-sm font-semibold text-foreground">Header Centralizado</p>
            <p className="text-xs text-muted-foreground">Subtítulo centralizado</p>
          </div>
        )}
        {index === 3 && (
          <div className="panel p-4 hover:border-border/80 hover:bg-muted/40 transition-[border-color,background-color] duration-150 ease-out cursor-pointer">
            <p className="text-xs text-muted-foreground">Hover: border + bg shift</p>
          </div>
        )}
        {index === 4 && (
          <div>
            <div className="border-b border-border" />
            <div className="h-px bg-muted-foreground/20 my-1" />
          </div>
        )}

        <p className="text-xs text-muted-foreground mt-3">{wrong}</p>
      </div>

      {/* Right */}
      <div className="p-5 bg-card relative">
        <div className="absolute top-0 left-0 w-1 h-full bg-status-success/40" />
        <p className="text-xs font-semibold text-status-success mb-2 flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5" /> CERTO
        </p>
        <p className="text-sm text-foreground mb-3">{title}</p>

        {index === 0 && (
          <div className="flex gap-2">
            {[0, 1, 2].map(j => (
              <div key={j} className="w-16 h-10 rounded-sm bg-muted border border-border" />
            ))}
          </div>
        )}
        {index === 1 && (
          <div className="panel p-4 flex items-center gap-2">
            <Settings className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">Configurações</p>
          </div>
        )}
        {index === 2 && (
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">Header Alinhado</p>
            <p className="text-xs text-muted-foreground">Subtítulo alinhado à esquerda</p>
          </div>
        )}
        {index === 3 && (
          <div className="panel p-4 hover:shadow-card-hover cursor-pointer">
            <p className="text-xs text-muted-foreground">Hover: shadow upgrade</p>
          </div>
        )}
        {index === 4 && (
          <div>
            <div className="border-b border-border" />
          </div>
        )}

        <p className="text-xs text-muted-foreground mt-3">{right}</p>
      </div>
    </div>
  );
}

export default DesignSystem;
