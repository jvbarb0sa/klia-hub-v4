import { Suspense, lazy, useEffect, useMemo } from 'react';
import { useChangelogStore } from '@/stores/changelogStore';
import { latestRelease } from '@/config/changelog';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';

// three + postprocessing só descem quando o modal abre. Ver ChangelogBanner.tsx.
const ChangelogBanner = lazy(() => import('./ChangelogBanner'));

const SECTIONS: Record<string, { title: string; dot: string; text: string }> = {
  novidades: { title: 'Novidades', dot: 'bg-status-success', text: 'text-status-success' },
  melhorias: { title: 'Melhorias', dot: 'bg-status-info', text: 'text-status-info' },
  correcoes: { title: 'Correções', dot: 'bg-status-warning', text: 'text-status-warning' },
};

const CATEGORY_ORDER: Array<keyof typeof SECTIONS> = ['novidades', 'melhorias', 'correcoes'];

function scrollToSection(key: string) {
  document
    .getElementById(`changelog-sec-${key}`)
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function ChangelogModal() {
  const { isOpen, hasUnread, open, setIsOpen } = useChangelogStore();

  // Abre sozinho na primeira visita após uma nova versão ser publicada.
  useEffect(() => {
    if (hasUnread) open();
    // roda só no mount: fechar marca como lido e não deve reabrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(() => {
    const map: Record<string, number> = { novidades: 0, melhorias: 0, correcoes: 0 };
    for (const s of latestRelease.changes) {
      if (map[s.category] !== undefined) map[s.category] += s.items.length;
    }
    return map;
  }, []);

  const total = counts.novidades + counts.melhorias + counts.correcoes;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent
        className={cn(
          // "Modo Batman": o modal é sempre dark, independente do tema do app —
          // a classe `dark` re-escopa todos os tokens para a calibração escura.
          'dark bg-background text-foreground border-white/10',
          'p-0 gap-0 overflow-hidden flex flex-col',
          'shadow-[0_24px_80px_-16px_rgba(0,0,0,0.8)]',
          'w-[calc(100%-24px)] sm:max-w-[680px]',
          'max-h-[calc(100dvh-32px)] sm:max-h-[min(720px,calc(100dvh-48px))]',
          // o botão de fechar fica sobre o banner escuro
          '[&>button]:text-white/50 [&>button:hover]:text-white [&>button]:z-10',
        )}
      >
        {/* Banner + identificação da versão sobrepostos, sem emenda */}
        <div className="shrink-0 relative">
          <Suspense fallback={<div className="h-28 sm:h-32 w-full bg-[#020202]" />}>
            <ChangelogBanner />
          </Suspense>

          <div className="absolute bottom-0 left-0 right-0 px-6 sm:px-7 pb-3 flex items-baseline gap-2.5">
            <span className="font-mono-data text-[11px] font-semibold px-2 py-0.5 rounded-[6px] border border-primary/40 bg-primary/10 text-primary shadow-[0_0_16px_-4px_hsl(var(--primary)/0.5)]">
              v{latestRelease.version}
            </span>
            <span className="font-mono-data text-[11px] uppercase tracking-[0.14em] text-white/40">
              {latestRelease.date}
            </span>
          </div>
        </div>

        <div className="shrink-0 px-6 sm:px-7 pt-4 pb-5 border-b border-white/[0.06]">
          <DialogTitle className="text-[22px] sm:text-[24px] leading-tight font-semibold tracking-tight text-foreground">
            {latestRelease.title}
          </DialogTitle>
          {latestRelease.description && (
            <DialogDescription className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground max-w-[58ch]">
              {latestRelease.description}
            </DialogDescription>
          )}

          {/* Sumário de categorias — clicável, rola até a seção */}
          <div className="mt-4 flex items-stretch rounded-[8px] border border-white/[0.08] bg-white/[0.02] overflow-hidden">
            {CATEGORY_ORDER.map((key, idx) => {
              const meta = SECTIONS[key];
              const disabled = counts[key] === 0;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={() => scrollToSection(key)}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 px-3 py-2.5 transition-colors',
                    idx > 0 && 'border-l border-white/[0.08]',
                    disabled
                      ? 'opacity-40 cursor-default'
                      : 'hover:bg-white/[0.04] focus-visible:bg-white/[0.04] focus-visible:outline-none',
                  )}
                >
                  <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full shrink-0', meta.dot)} />
                  <span className="text-[12px] text-muted-foreground truncate">{meta.title}</span>
                  <span className="font-mono-data text-[13px] font-semibold text-foreground tabular-nums">
                    {counts[key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-6 sm:px-7 py-5 flex flex-col gap-7">
            {latestRelease.changes.map((section) => {
              const meta = SECTIONS[section.category];
              if (!meta) return null;

              return (
                <section
                  key={section.category}
                  id={`changelog-sec-${section.category}`}
                  className="scroll-mt-3"
                >
                  <header className="flex items-center gap-2 mb-2">
                    <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
                    <h4 className={cn('text-[11px] font-semibold uppercase tracking-[0.1em]', meta.text)}>
                      {meta.title}
                    </h4>
                    <span className="font-mono-data text-[11px] text-muted-foreground/60 tabular-nums">
                      {section.items.length.toString().padStart(2, '0')}
                    </span>
                    <div className="flex-1 h-px bg-gradient-to-r from-white/[0.08] to-transparent ml-1" />
                  </header>

                  <ul className="flex flex-col">
                    {section.items.map((item, idx) => (
                      <li
                        key={idx}
                        className={cn(
                          'group flex gap-3 py-2.5 px-2 -mx-2 rounded-[6px] transition-colors hover:bg-white/[0.025]',
                          idx > 0 && 'border-t border-white/[0.05]',
                        )}
                      >
                        <span className="font-mono-data text-[11px] leading-[1.6] text-muted-foreground/50 group-hover:text-primary/80 transition-colors tabular-nums pt-[2px] w-6 shrink-0">
                          {(idx + 1).toString().padStart(2, '0')}
                        </span>
                        <span className="text-[14px] leading-[1.55] text-foreground/90 min-w-0">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </ScrollArea>

        <div className="shrink-0 px-6 sm:px-7 py-3 border-t border-white/[0.06] bg-white/[0.015] flex items-center justify-between gap-3">
          <span className="font-mono-data text-[11px] uppercase tracking-wide text-muted-foreground/70 tabular-nums">
            {total} {total === 1 ? 'mudança' : 'mudanças'} nesta versão
          </span>
          <Button onClick={() => setIsOpen(false)} size="sm">
            Entendi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
