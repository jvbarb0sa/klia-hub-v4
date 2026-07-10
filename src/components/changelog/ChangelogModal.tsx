import { Suspense, lazy, useEffect } from 'react';
import { useChangelogStore } from '@/stores/changelogStore';
import { latestRelease } from '@/config/changelog';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Plus, ArrowUp, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';

// three + postprocessing só descem quando o modal abre. Ver ChangelogBanner.tsx.
const ChangelogBanner = lazy(() => import('./ChangelogBanner'));

const SECTIONS: Record<string, { title: string; Icon: typeof Plus; tone: string }> = {
  novidades: { title: 'Novidades', Icon: Plus, tone: 'text-status-success' },
  melhorias: { title: 'Melhorias', Icon: ArrowUp, tone: 'text-status-info' },
  correcoes: { title: 'Correções', Icon: Wrench, tone: 'text-status-warning' },
};

export function ChangelogModal() {
  const { isOpen, hasUnread, open, setIsOpen } = useChangelogStore();

  // Abre sozinho na primeira visita após uma nova versão ser publicada.
  useEffect(() => {
    if (hasUnread) open();
    // roda só no mount: fechar marca como lido e não deve reabrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent
        className={cn(
          'p-0 gap-0 overflow-hidden sm:max-w-[560px]',
          // o botão de fechar fica sobre o banner escuro
          '[&>button]:text-white/60 [&>button:hover]:text-white [&>button]:z-10',
        )}
      >
        <Suspense fallback={<div className="h-40 w-full bg-[#020202]" />}>
          <ChangelogBanner />
        </Suspense>

        <div className="px-7 pt-5 pb-6 border-b border-border">
          <div className="flex items-center gap-2.5 mb-3">
            <span className="font-mono-data text-[11px] font-semibold px-2 py-0.5 rounded-[6px] border border-border bg-secondary text-foreground">
              v{latestRelease.version}
            </span>
            <span className="section-label text-muted-foreground">{latestRelease.date}</span>
          </div>

          <DialogTitle className="t-display font-semibold text-foreground">
            {latestRelease.title}
          </DialogTitle>
          {latestRelease.description && (
            <DialogDescription className="t-body text-muted-foreground mt-1.5">
              {latestRelease.description}
            </DialogDescription>
          )}
        </div>

        <ScrollArea className="max-h-[48vh]">
          <div className="px-7 py-6 flex flex-col gap-7">
            {latestRelease.changes.map((section) => {
              const meta = SECTIONS[section.category];
              if (!meta) return null;
              const { Icon, title, tone } = meta;

              return (
                <section key={section.category} className="flex gap-4">
                  <div className="mt-0.5 shrink-0 h-7 w-7 rounded-[6px] border border-border bg-secondary flex items-center justify-center">
                    <Icon className={cn('h-3.5 w-3.5', tone)} strokeWidth={2.25} />
                  </div>
                  <div className="flex flex-col gap-2 pt-0.5 min-w-0">
                    <h4 className="section-label text-muted-foreground">{title}</h4>
                    <ul className="flex flex-col gap-2.5">
                      {section.items.map((item, idx) => (
                        <li key={idx} className="t-body text-foreground flex gap-2.5">
                          <span aria-hidden className="mt-[7px] h-1 w-1 rounded-full bg-border shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              );
            })}
          </div>
        </ScrollArea>

        <div className="px-7 py-4 border-t border-border flex justify-end">
          <Button onClick={() => setIsOpen(false)} className="w-full sm:w-auto">
            Entendi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
