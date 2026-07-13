import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useChangelogStore } from '@/stores/changelogStore';
import { changelogData, latestRelease } from '@/config/changelog';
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
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [activeSection, setActiveSection] = useState<string>(CATEGORY_ORDER[0]);
  const bodyRef = useRef<HTMLDivElement>(null);

  const release = changelogData[selectedIdx] ?? latestRelease;

  // Abre sozinho na primeira visita após uma nova versão ser publicada.
  useEffect(() => {
    if (hasUnread) open();
    // roda só no mount: fechar marca como lido e não deve reabrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reabrir sempre volta para a release atual, não para a última navegada.
  useEffect(() => {
    if (isOpen) setSelectedIdx(0);
  }, [isOpen]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { novidades: 0, melhorias: 0, correcoes: 0 };
    for (const s of release.changes) {
      if (map[s.category] !== undefined) map[s.category] += s.items.length;
    }
    return map;
  }, [release]);

  const total = counts.novidades + counts.melhorias + counts.correcoes;
  const firstCategory = CATEGORY_ORDER.find((c) => counts[c] > 0) ?? CATEGORY_ORDER[0];

  useEffect(() => {
    setActiveSection(firstCategory);
  }, [firstCategory, selectedIdx]);

  // O viewport de scroll é o do Radix ScrollArea, não o próprio conteúdo.
  const getViewport = () =>
    (bodyRef.current?.closest('[data-radix-scroll-area-viewport]') as HTMLElement | null) ?? null;

  // Scroll-spy: a tab ativa acompanha a seção visível enquanto o usuário rola.
  useEffect(() => {
    if (!isOpen) return;
    const viewport = getViewport();
    if (!viewport) return;

    const onScroll = () => {
      const sections = Array.from(
        viewport.querySelectorAll<HTMLElement>('[data-changelog-section]'),
      );
      if (sections.length === 0) return;
      const viewportTop = viewport.getBoundingClientRect().top;
      let current = sections[0].dataset.changelogSection ?? '';
      for (const s of sections) {
        if (s.getBoundingClientRect().top - viewportTop <= 88) {
          current = s.dataset.changelogSection ?? current;
        }
      }
      // no fim do scroll a última seção vence, mesmo que curta demais para cruzar o topo
      if (viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 8) {
        current = sections[sections.length - 1].dataset.changelogSection ?? current;
      }
      setActiveSection(current);
    };

    onScroll();
    viewport.addEventListener('scroll', onScroll, { passive: true });
    return () => viewport.removeEventListener('scroll', onScroll);
  }, [isOpen, selectedIdx]);

  function selectRelease(idx: number) {
    setSelectedIdx(idx);
    requestAnimationFrame(() => getViewport()?.scrollTo({ top: 0 }));
  }

  function scrollToSection(key: string) {
    setActiveSection(key);
    getViewport()
      ?.querySelector(`#changelog-sec-${key}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent
        className={cn(
          'p-0 gap-0 overflow-hidden flex flex-col',
          // Segue o tema: card branco no claro, card escuro no escuro — tokens já calibrados.
          'bg-card text-card-foreground border-border',
          'rounded-[12px] sm:rounded-[14px]',
          'shadow-[0_24px_80px_-16px_rgba(0,0,0,0.35)] dark:shadow-[0_24px_80px_-16px_rgba(0,0,0,0.8)]',
          'w-[calc(100%-20px)] sm:max-w-[860px]',
          'h-[min(760px,calc(100dvh-24px))] sm:h-[min(700px,calc(100dvh-48px))]',
          // o botão de fechar fica sobre o banner, que é sempre preto
          // eslint-disable-next-line no-restricted-syntax -- o X assenta no banner sempre-preto, precisa ser claro nos dois temas
          '[&>button]:z-20 [&>button]:text-white/50 [&>button:hover]:text-white',
        )}
      >
        {/* ── Banner: sempre preto, assinatura do painel — o tema começa abaixo ──
            O escopo `dark` re-mapeia os tokens (chip, data) para a calibração
            escura, já que o banner não segue o tema do app. */}
        <div className="dark relative shrink-0">
          <Suspense fallback={<div className="h-40 sm:h-48 w-full bg-background" />}>
            <ChangelogBanner />
          </Suspense>

          <div className="absolute bottom-0 left-0 right-0 px-5 sm:px-8 pb-3.5 flex items-baseline gap-2.5">
            <span className="font-mono-data text-[11px] font-semibold px-2 py-0.5 rounded-[6px] border border-primary/40 bg-primary/10 text-primary shadow-[0_0_16px_-4px_hsl(var(--primary)/0.5)]">
              v{release.version}
            </span>
            <span className="font-mono-data text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              {release.date}
            </span>
          </div>
        </div>

        {/* ── Cabeçalho: daqui para baixo tudo segue o tema ────────────────── */}
        <div className="shrink-0 px-5 sm:px-8 pt-4 sm:pt-5 border-b border-border">
          <DialogTitle className="text-[22px] sm:text-[26px] leading-[1.2] font-semibold tracking-tight text-foreground text-balance">
            {release.title}
          </DialogTitle>
          <DialogDescription
            className={cn(
              'mt-1.5 text-[14px] sm:text-[15px] leading-relaxed text-muted-foreground max-w-[62ch]',
              !release.description && 'sr-only',
            )}
          >
            {release.description ?? `Notas da versão ${release.version}`}
          </DialogDescription>

          {/* Tabs de categoria — rolam até a seção e acompanham o scroll */}
          <nav aria-label="Seções da versão" className="mt-4 sm:mt-5 -mx-1 flex">
              {CATEGORY_ORDER.map((key) => {
                const meta = SECTIONS[key];
                const disabled = counts[key] === 0;
                const isActive = !disabled && activeSection === key;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={disabled}
                    onClick={() => scrollToSection(key)}
                    className={cn(
                      'relative flex items-center gap-2 px-3 sm:px-3.5 py-2.5 rounded-t-[8px] text-[12.5px] transition-colors',
                      'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                      disabled && 'opacity-35 cursor-default',
                      !disabled && !isActive && 'text-muted-foreground hover:text-foreground hover:bg-accent/60',
                      isActive && 'text-foreground bg-accent/50',
                    )}
                  >
                    <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full shrink-0', meta.dot)} />
                    <span>{meta.title}</span>
                    <span
                      className={cn(
                        'font-mono-data text-[12px] font-semibold tabular-nums',
                        isActive ? 'text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {counts[key]}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        'absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-primary transition-opacity',
                        isActive ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                  </button>
                );
              })}
          </nav>
        </div>

        {/* ── Corpo: histórico de versões à esquerda, notas à direita ──────── */}
        <div className="flex flex-1 min-h-0">
          <aside className="hidden sm:flex w-[190px] shrink-0 flex-col border-r border-border bg-muted/30">
            <span className="px-5 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
              Histórico
            </span>
            <ScrollArea className="flex-1 min-h-0">
              <nav aria-label="Versões publicadas" className="p-2 flex flex-col gap-0.5">
                {changelogData.map((rel, i) => {
                  const isSel = i === selectedIdx;
                  return (
                    <button
                      key={rel.version}
                      type="button"
                      onClick={() => selectRelease(i)}
                      aria-current={isSel ? 'true' : undefined}
                      className={cn(
                        'group flex flex-col gap-0.5 rounded-[8px] px-3 py-2.5 text-left transition-colors',
                        'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                        isSel ? 'bg-accent' : 'hover:bg-accent/50',
                      )}
                    >
                      <span className="flex items-center gap-2 w-full">
                        <span
                          aria-hidden
                          className={cn(
                            'h-1.5 w-1.5 rounded-full shrink-0 transition-colors',
                            isSel ? 'bg-primary' : 'bg-muted-foreground/30 group-hover:bg-muted-foreground/60',
                          )}
                        />
                        <span
                          className={cn(
                            'font-mono-data text-[12.5px] font-semibold tabular-nums',
                            isSel ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground',
                          )}
                        >
                          v{rel.version}
                        </span>
                        {i === 0 && (
                          <span className="ml-auto font-mono-data text-[9px] uppercase tracking-[0.08em] px-1.5 py-[3px] rounded-[4px] border border-primary/30 bg-primary/10 text-primary">
                            Atual
                          </span>
                        )}
                      </span>
                      <span className="pl-3.5 text-[11px] leading-snug text-muted-foreground/80">
                        {rel.date}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </ScrollArea>
          </aside>

          <div className="flex-1 min-w-0 flex flex-col">
            {/* Mobile: o histórico vira chips horizontais */}
            <div className="sm:hidden shrink-0 flex items-center gap-1.5 px-4 py-2.5 overflow-x-auto border-b border-border/60">
              {changelogData.map((rel, i) => {
                const isSel = i === selectedIdx;
                return (
                  <button
                    key={rel.version}
                    type="button"
                    onClick={() => selectRelease(i)}
                    aria-current={isSel ? 'true' : undefined}
                    className={cn(
                      'shrink-0 flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono-data text-[11.5px] font-semibold tabular-nums transition-colors',
                      isSel
                        ? 'border-primary/40 bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground hover:text-foreground',
                    )}
                  >
                    v{rel.version}
                    {i === 0 && <span aria-hidden className="h-1 w-1 rounded-full bg-primary" />}
                  </button>
                );
              })}
            </div>

            <ScrollArea className="flex-1 min-h-0">
              {/* key re-monta o conteúdo ao trocar de versão e replay das animações */}
              <div
                ref={bodyRef}
                key={release.version}
                className="px-5 sm:px-8 py-5 sm:py-6 flex flex-col gap-8"
              >
                {release.changes.map((section) => {
                  const meta = SECTIONS[section.category];
                  if (!meta) return null;

                  return (
                    <section
                      key={section.category}
                      id={`changelog-sec-${section.category}`}
                      data-changelog-section={section.category}
                      className="scroll-mt-4"
                    >
                      <header className="flex items-center gap-2 mb-2">
                        <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
                        <h4 className={cn('text-[11px] font-semibold uppercase tracking-[0.1em]', meta.text)}>
                          {meta.title}
                        </h4>
                        <span className="font-mono-data text-[11px] text-muted-foreground/70 tabular-nums">
                          {section.items.length.toString().padStart(2, '0')}
                        </span>
                        <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent ml-1" />
                      </header>

                      <ul className="flex flex-col">
                        {section.items.map((item, idx) => (
                          <li
                            key={idx}
                            style={{ animationDelay: `${Math.min(idx * 45, 270)}ms` }}
                            className={cn(
                              'group flex gap-3 py-2.5 px-2 -mx-2 rounded-[6px] transition-colors hover:bg-accent/50',
                              'animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-both duration-300',
                              idx > 0 && 'border-t border-border/60',
                            )}
                          >
                            <span className="font-mono-data text-[11px] leading-[1.6] text-muted-foreground/60 group-hover:text-primary transition-colors tabular-nums pt-[2px] w-6 shrink-0">
                              {(idx + 1).toString().padStart(2, '0')}
                            </span>
                            <span className="text-[14px] leading-[1.6] text-foreground/95 min-w-0">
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
          </div>
        </div>

        {/* ── Rodapé ───────────────────────────────────────────────────────── */}
        <div className="shrink-0 px-5 sm:px-8 py-3 border-t border-border bg-muted/40 flex items-center justify-between gap-3">
          <span className="font-mono-data text-[11px] uppercase tracking-[0.08em] text-muted-foreground tabular-nums">
            {total} {total === 1 ? 'mudança' : 'mudanças'} · v{release.version}
          </span>
          <Button onClick={() => setIsOpen(false)} size="sm">
            Entendi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
