import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * IconButton — botão compacto somente com ícone.
 *
 * - Sizes: sm=36px, md=40px
 * - Variants:
 *    - ghost (default): transparente; hover bg-muted/40
 *    - subtle: bg-muted/30; hover bg-muted/45
 *    - solid: bg-foreground text-background (uso pontual)
 *    - outline: border-border
 */

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: "sm" | "md";
  variant?: "ghost" | "subtle" | "solid" | "outline";
  active?: boolean;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ size = "sm", variant = "ghost", active = false, className, type = "button", children, ...props }, ref) => {
    const dim = size === "md" ? "h-10 w-10" : "h-9 w-9";
    const variants: Record<string, string> = {
      ghost: "bg-transparent text-muted-foreground hover:bg-muted/40 hover:text-foreground",
      subtle: "bg-muted/30 text-foreground hover:bg-muted/45",
      solid: "bg-foreground text-background hover:bg-foreground/90",
      outline:
        "bg-background border border-border text-muted-foreground hover:bg-muted/35 hover:border-foreground/20 hover:text-foreground",
    };
    return (
      <button
        ref={ref}
        type={type}
        data-active={active ? "true" : "false"}
        className={cn(
          "inline-flex items-center justify-center rounded-[6px]",
          "transition-colors duration-150 ease-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/15",
          "disabled:opacity-50 disabled:pointer-events-none",
          "[&_svg]:size-4 [&_svg]:shrink-0",
          dim,
          active ? "bg-foreground text-background hover:bg-foreground/90" : variants[variant],
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);
IconButton.displayName = "IconButton";