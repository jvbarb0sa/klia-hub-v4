import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, AlertTriangle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';

export interface GuidelineCardProps {
  id: string;
  title: string;
  content: {
    what: React.ReactNode;
    how: React.ReactNode;
    why: React.ReactNode;
  };
  alert?: {
    type: 'warning' | 'info';
    text: React.ReactNode;
  };
  defaultExpanded?: boolean;
}

export function GuidelineCard({ id, title, content, alert, defaultExpanded = true }: GuidelineCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className="rounded-md border border-border bg-card overflow-hidden relative shadow-sm">
      {/* Left accent border */}
      <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-primary" />

      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 bg-card hover:bg-muted/30 transition-colors text-left"
      >
        <div className="flex items-center gap-4 pl-2">
          <span className="font-mono-data text-sm font-semibold text-primary">{id}</span>
          <span className="text-sm font-semibold text-foreground">{title}</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2">
            <Badge label="O QUE" color="blue" />
            <Badge label="COMO" color="green" />
            <Badge label="POR QUÊ" color="orange" />
          </div>
          <div className="flex items-center gap-3 border-l border-border pl-4">
            {/* Click stops propagation so checkbox doesn't toggle accordion if clicked directly, though here it's just visual */}
            <div onClick={(e) => e.stopPropagation()}>
              <Checkbox className="rounded-[4px] border-border data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 text-muted-foreground transition-transform duration-200",
                expanded ? "rotate-180" : ""
              )}
            />
          </div>
        </div>
      </button>

      {/* Expandable Body */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-border">
              {/* 3 Columns */}
              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
                {/* O QUE */}
                <div className="p-5 space-y-3">
                  <h4 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    O Que É
                  </h4>
                  <div className="text-[13px] leading-relaxed text-muted-foreground">
                    {content.what}
                  </div>
                </div>

                {/* COMO */}
                <div className="p-5 space-y-3">
                  <h4 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                    Como Fazer
                  </h4>
                  <div className="text-[13px] leading-relaxed text-muted-foreground">
                    {content.how}
                  </div>
                </div>

                {/* POR QUÊ */}
                <div className="p-5 space-y-3">
                  <h4 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                    Por Que Precisa Ser Assim
                  </h4>
                  <div className="text-[13px] leading-relaxed text-muted-foreground">
                    {content.why}
                  </div>
                </div>
              </div>

              {/* Alert (Optional) */}
              {alert && (
                <div
                  className={cn(
                    "flex items-start gap-3 p-4 text-[13px] border-t border-border",
                    alert.type === 'warning'
                      ? "bg-orange-500/10 text-orange-700 dark:text-orange-400"
                      : "bg-blue-500/10 text-blue-700 dark:text-blue-400"
                  )}
                >
                  {alert.type === 'warning' ? (
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                  ) : (
                    <Info className="h-4 w-4 mt-0.5 shrink-0" />
                  )}
                  <div className="leading-relaxed">{alert.text}</div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Badge({ label, color }: { label: string; color: 'blue' | 'green' | 'orange' }) {
  const colorStyles = {
    blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    green: 'bg-green-500/10 text-green-600 dark:text-green-400',
    orange: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
  };

  return (
    <span className={cn("px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider", colorStyles[color])}>
      {label}
    </span>
  );
}
