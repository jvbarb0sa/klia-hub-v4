import { useEffect, useState } from 'react';
import { useChangelogStore } from '@/stores/changelogStore';
import { changelogData } from '@/config/changelog';
import { ResponsiveModal, ResponsiveModalContent, ResponsiveModalHeader, ResponsiveModalTitle, ResponsiveModalDescription } from '@/components/ui/responsive-modal';
import { Sparkles, ArrowUp, Wrench, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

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
      <ResponsiveModalContent className="sm:max-w-[540px] p-0 overflow-hidden bg-background border-border/50 shadow-2xl rounded-2xl">
        <ResponsiveModalHeader className="relative px-7 py-7 border-b border-border/40 overflow-hidden text-left bg-muted/20">
          {/* Subtle noise/gradient background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.03] via-transparent to-transparent pointer-events-none" />
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-primary/[0.04] rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <Badge className="font-mono text-[11px] px-2 py-0.5 rounded-md border-primary/20 bg-primary/10 text-primary hover:bg-primary/10 font-semibold tracking-wide">
                v{latestRelease.version}
              </Badge>
              <span className="text-[13px] text-muted-foreground/80 font-medium">
                {latestRelease.date}
              </span>
            </div>

            <div className="space-y-1.5">
              <ResponsiveModalTitle className="text-2xl font-semibold tracking-tight text-foreground">
                O que há de novo
              </ResponsiveModalTitle>
              {latestRelease.description && (
                <ResponsiveModalDescription className="text-[15px] text-muted-foreground leading-relaxed max-w-[95%]">
                  {latestRelease.description}
                </ResponsiveModalDescription>
              )}
            </div>
          </div>
        </ResponsiveModalHeader>

        <ScrollArea className="max-h-[60vh] sm:max-h-[55vh]">
          <div className="p-7 relative">
            {/* Timeline line */}
            <div className="absolute left-[41px] top-9 bottom-10 w-px bg-border/40 pointer-events-none hidden sm:block" />

            <div className="flex flex-col gap-9">
              {latestRelease.changes.map((changeSection, index) => {
                let Icon = Sparkles;
                let title = 'Novidades';
                let iconContainerClass = "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";

                if (changeSection.category === 'melhorias') {
                  Icon = ArrowUp;
                  title = 'Melhorias';
                  iconContainerClass = "bg-blue-500/10 text-blue-600 border-blue-500/20";
                } else if (changeSection.category === 'correcoes') {
                  Icon = Wrench;
                  title = 'Correções';
                  iconContainerClass = "bg-orange-500/10 text-orange-600 border-orange-500/20";
                }

                return (
                  <div key={index} className="flex gap-5 relative z-10">
                    <div className={cn(
                      "mt-0.5 flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center border ring-4 ring-background",
                      iconContainerClass
                    )}>
                      <Icon className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </div>
                    <div className="flex flex-col gap-2.5 pt-1">
                      <h4 className="text-sm font-semibold text-foreground tracking-tight">
                        {title}
                      </h4>
                      <ul className="flex flex-col gap-3">
                        {changeSection.items.map((item, idx) => (
                          <li key={idx} className="text-[14.5px] leading-[1.6] text-muted-foreground/90 flex gap-2">
                            <span className="text-muted-foreground/40 select-none mt-1.5 h-1.5 w-1.5 rounded-full bg-border shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </ScrollArea>

        <div className="px-6 py-4 border-t border-border/40 bg-muted/10 flex justify-end">
          <Button onClick={() => handleOpenChange(false)} className="w-full sm:w-auto font-medium rounded-lg px-6">
            Entendi
          </Button>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
