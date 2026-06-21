import { useEffect, useState } from 'react';
import { useChangelogStore } from '@/stores/changelogStore';
import { changelogData } from '@/config/changelog';
import { ResponsiveModal, ResponsiveModalContent, ResponsiveModalHeader, ResponsiveModalTitle, ResponsiveModalDescription } from '@/components/ui/responsive-modal';
import { Sparkles, Rocket, Bug, PartyPopper } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'klia_last_viewed_changelog';

export function ChangelogModal() {
  const { isOpen, setIsOpen, close } = useChangelogStore();
  const [hasMounted, setHasMounted] = useState(false);

  const latestRelease = changelogData[0];

  useEffect(() => {
    setHasMounted(true);
    // Check local storage on mount
    const lastViewed = localStorage.getItem(STORAGE_KEY);
    if (lastViewed !== latestRelease.version) {
      setIsOpen(true);
    }
  }, [latestRelease.version, setIsOpen]);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      localStorage.setItem(STORAGE_KEY, latestRelease.version);
    }
  };

  if (!hasMounted) return null;

  return (
    <ResponsiveModal open={isOpen} onOpenChange={handleOpenChange}>
      <ResponsiveModalContent className="sm:max-w-[500px] p-0 overflow-hidden bg-card border-border/60">
        <ResponsiveModalHeader className="p-6 pb-4 border-b border-border/40 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <PartyPopper className="w-5 h-5 text-primary" />
            </div>
            <div>
              <ResponsiveModalTitle className="text-xl font-semibold tracking-tight">
                O que há de novo no KLIA HUB
              </ResponsiveModalTitle>
              <ResponsiveModalDescription className="text-sm text-muted-foreground mt-0.5">
                Versão {latestRelease.version} — {latestRelease.date}
              </ResponsiveModalDescription>
            </div>
          </div>
          {latestRelease.description && (
            <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
              {latestRelease.description}
            </p>
          )}
        </ResponsiveModalHeader>

        <ScrollArea className="max-h-[60vh] sm:max-h-[50vh]">
          <div className="p-6 flex flex-col gap-8">
            {latestRelease.changes.map((changeSection, index) => {
              let Icon = Sparkles;
              let title = 'Novidades';
              let iconClass = 'text-primary';
              let bgClass = 'bg-primary/10';

              if (changeSection.category === 'melhorias') {
                Icon = Rocket;
                title = 'Melhorias';
                iconClass = 'text-emerald-500';
                bgClass = 'bg-emerald-500/10';
              } else if (changeSection.category === 'correcoes') {
                Icon = Bug;
                title = 'Correções';
                iconClass = 'text-amber-500';
                bgClass = 'bg-amber-500/10';
              }

              return (
                <div key={index} className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <div className={cn("w-6 h-6 rounded-md flex items-center justify-center", bgClass)}>
                      <Icon className={cn("w-3.5 h-3.5", iconClass)} />
                    </div>
                    <h4 className="text-sm font-semibold text-foreground tracking-tight uppercase">
                      {title}
                    </h4>
                  </div>
                  <ul className="flex flex-col gap-3 pl-[34px]">
                    {changeSection.items.map((item, idx) => (
                      <li key={idx} className="text-[13.5px] leading-relaxed text-muted-foreground relative before:absolute before:left-[-16px] before:top-[8px] before:w-1.5 before:h-1.5 before:bg-border before:rounded-full">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-border/40 bg-muted/20 flex justify-end">
          <Button onClick={() => handleOpenChange(false)} variant="default" className="w-full sm:w-auto font-medium">
            Entendi
          </Button>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
