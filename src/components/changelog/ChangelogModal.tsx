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
          'p-0 gap-0 overflow-hidden flex flex-col',
          'w-[calc(100%-24px)] sm:max-w-[680px]',
          'max-h-[calc(100dvh-32px)] sm:max-h-[min(720px,calc(100dvh-48px))]',
          // o botão de fechar fica sobre o banner escuro
          '[&>button]:text-white/60 [&>button:hover]:text-white [&>button]:z-10',
        )}
      >
        <div className="shrink-0">
          <Suspense fallback={<div className="h-24 sm:h-28 w-full bg-[#020202]" />}>
            <ChangelogBanner />
          </Suspense>
        </div>

        <div className="shrink-0 px-6 sm:px-7 pt-4 pb-4 border-b border-border">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono-data text-[11px] font-semibold px-1.5 py-0.5 rounded-[6px] border border-border bg-secondary text-foreground">
              v{latestRelease.version}
            </span>
            <span className="font-mono-data text-[11px] uppercase tracking-wide text-muted-foreground">
              {latestRelease.date}
            </span>
          </div>

          <DialogTitle className="text-[22px] sm:text-[24px] leading-tight font-semibold text-foreground">
            {latestRelease.title}
          </DialogTitle>
          {latestRelease.description && (
            <DialogDescription className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground max-w-[58ch]">
              {latestRelease.description}
            </DialogDescription>
          )}

          <div className="mt-4 flex items-stretch rounded-[6px] border border-border bg-secondary/40 overflow-hidden">
            {CATEGORY_ORDER.map((key, idx) => {
              const meta = SECTIONS[key];
              return (
                <div
                  key={key}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 px-3 py-2',
                    idx > 0 && 'border-l border-border',
                  )}
                >
                  <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full shrink-0', meta.dot)} />
                  <span className="text-[12px] text-muted-foreground truncate">{meta.title}</span>
                  <span className="font-mono-data text-[13px] font-semibold text-foreground tabular-nums">
                    {counts[key]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-6 sm:px-7 py-5 flex flex-col gap-6">
            {latestRelease.changes.map((section) => {
              const meta = SECTIONS[section.category];
              if (!meta) return null;

              return (
                <section key={section.category}>
                  <header className="flex items-center gap-2 mb-3">
                    <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
                    <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">
                      {meta.title}
                    </h4>
                    <span className="font-mono-data text-[11px] text-muted-foreground tabular-nums">
                      {section.items.length.toString().padStart(2, '0')}
                    </span>
                    <div className="flex-1 h-px bg-border ml-1" />
                  </header>

                  <ul className="flex flex-col">
                    {section.items.map((item, idx) => (
                      <li
                        key={idx}
                        className={cn(
                          'flex gap-3 py-2.5',
                          idx > 0 && 'border-t border-border/60',
                        )}
                      >
                        <span className="font-mono-data text-[11px] leading-[1.6] text-muted-foreground tabular-nums pt-[2px] w-6 shrink-0">
                          {(idx + 1).toString().padStart(2, '0')}
                        </span>
                        <span className="text-[14px] leading-[1.55] text-foreground min-w-0">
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

        <div className="shrink-0 px-6 sm:px-7 py-3 border-t border-border bg-background flex items-center justify-between gap-3">
          <span className="text-[12px] text-muted-foreground">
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
