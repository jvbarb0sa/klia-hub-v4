import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * FilterChip — controle de filtro rápido (status, categoria).
 * Contrato visual unificado do painel.
 *
 * - Altura fixa: 36px (control-sm)
 * - Radius: 6px
 * - Ativo: bg-foreground text-background
 * - Inativo: bg-background border-border text-muted-foreground
 * - Hover: bg-muted/35 + border-foreground/20
 * - Focus: ring-2 ring-primary/15 border-primary/50
 */

export interface FilterChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  count?: number | string;
  icon?: React.ReactNode;
}

export const FilterChip = React.forwardRef<HTMLButtonElement, FilterChipProps>(
  ({ active = false, count, icon, className, children, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        data-active={active ? "true" : "false"}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-[6px] border px-3.5 text-[14px] font-medium",
          "transition-colors duration-150 ease-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/15 focus-visible:border-primary/50",
          "disabled:opacity-50 disabled:pointer-events-none",
          active
            ? "bg-foreground text-background border-foreground"
            : "bg-background text-muted-foreground border-border hover:bg-muted/35 hover:border-foreground/20 hover:text-foreground",
          className,
        )}
        {...props}
      >
        {icon ? <span className="[&_svg]:size-4 [&_svg]:shrink-0">{icon}</span> : null}
        <span>{children}</span>
        {count !== undefined && count !== null ? (
          <span
            className={cn(
              "tabular-nums text-[13px]",
              active ? "text-background/70" : "text-muted-foreground/65",
            )}
          >
            {count}
          </span>
        ) : null}
      </button>
    );
  },
);
FilterChip.displayName = "FilterChip";