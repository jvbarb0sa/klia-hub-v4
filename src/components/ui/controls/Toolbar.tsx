import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Toolbar — container para barras de controles.
 * Padroniza gap, alinhamento e wrap responsivo.
 */

export interface ToolbarProps extends React.HTMLAttributes<HTMLDivElement> {
  align?: "start" | "between" | "end";
  wrap?: boolean;
}

export const Toolbar = React.forwardRef<HTMLDivElement, ToolbarProps>(
  ({ align = "between", wrap = true, className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        role="toolbar"
        className={cn(
          "flex items-center gap-3",
          wrap && "flex-wrap",
          align === "between" && "justify-between",
          align === "end" && "justify-end",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);
Toolbar.displayName = "Toolbar";

/**
 * ToolbarGroup — agrupador interno (ex: lado esquerdo de filtros).
 */
export interface ToolbarGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  gap?: "sm" | "md" | "lg";
}

export const ToolbarGroup = React.forwardRef<HTMLDivElement, ToolbarGroupProps>(
  ({ gap = "sm", className, children, ...props }, ref) => {
    const gapClass = gap === "lg" ? "gap-3" : gap === "md" ? "gap-2" : "gap-1.5";
    return (
      <div ref={ref} className={cn("flex items-center flex-wrap", gapClass, className)} {...props}>
        {children}
      </div>
    );
  },
);
ToolbarGroup.displayName = "ToolbarGroup";

/**
 * ToolbarLabel — label auxiliar antes de um grupo de chips (ex: PERÍODO).
 */
export function ToolbarLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground select-none",
        className,
      )}
    >
      {children}
    </span>
  );
}