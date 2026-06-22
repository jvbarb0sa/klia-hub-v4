import { useEffect, useState } from 'react';
import { useChangelogStore } from '@/stores/changelogStore';
import { changelogData } from '@/config/changelog';
import { ResponsiveModal, ResponsiveModalContent, ResponsiveModalHeader, ResponsiveModalTitle, ResponsiveModalDescription } from '@/components/ui/responsive-modal';
import { Sparkles, ArrowUpCircle, CheckCircle2 } from 'lucide-react';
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
      <ResponsiveModalContent className="sm:max-w-[520px] p-0 overflow-hidden bg-background border-border/40 shadow-2xl">
        <ResponsiveModalHeader className="relative p-6 pb-6 border-b border-border/30 overflow-hidden text-left">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />
          
          <div className="relative flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs px-2 py-0.5 border-border/50 bg-background/50 backdrop-blur-sm text-foreground">
                v{latestRelease.version}
              </Badge>
              <span className="text-[13px] text-muted-foreground font-medium">
                {latestRelease.date}
              </span>
            </div>

            <div>
              <ResponsiveModalTitle className="text-[22px] font-semibold tracking-tight text-foreground">
                O que há de novo
              </ResponsiveModalTitle>
              {latestRelease.description && (
                <ResponsiveModalDescription className="text-[15px] text-muted-foreground mt-2 leading-relaxed">
                  {latestRelease.description}
                </ResponsiveModalDescription>
              )}
            </div>
          </div>
        </ResponsiveModalHeader>

        <ScrollArea className="max-h-[60vh] sm:max-h-[55vh]">
          <div className="p-6 flex flex-col gap-10">
            {latestRelease.changes.map((changeSection, index) => {
              let Icon = Sparkles;
              let title = 'Novidades';

              if (changeSection.category === 'melhorias') {
                Icon = ArrowUpCircle;
                title = 'Melhorias';
              } else if (changeSection.category === 'correcoes') {
                Icon = CheckCircle2;
                title = 'Correções';
              }

              return (
                <div key={index} className="flex gap-4">
                  <div className="mt-0.5 flex-shrink-0">
                    <Icon className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
                  </div>
                  <div className="flex flex-col gap-2">
                    <h4 className="text-sm font-semibold text-foreground tracking-tight">
                      {title}
                    </h4>
                    <ul className="flex flex-col gap-3 mt-1">
                      {changeSection.items.map((item, idx) => (
                        <li key={idx} className="text-[14.5px] leading-relaxed text-muted-foreground">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-border/30 bg-background flex justify-end">
          <Button onClick={() => handleOpenChange(false)} variant="outline" className="w-full sm:w-auto font-medium shadow-sm">
            Fechar
          </Button>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
