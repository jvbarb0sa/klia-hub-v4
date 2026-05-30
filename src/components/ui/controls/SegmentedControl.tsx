import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * SegmentedControl — alternância entre opções irmãs (ex: Semana/Mês/Lista).
 *
 * - Container: 44px (control-md), bg-muted/25, border-border, rounded-[6px], padding 4px
 * - Item: 36px, padding 0 12px, text-[14px] font-medium
 * - Ativo: bg-background text-foreground shadow-sm
 * - Inativo: text-muted-foreground; hover: text-foreground bg-muted/35
 */

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  ariaLabel?: string;
}

export interface SegmentedControlProps<T extends string = string> {
  value: T;
  onValueChange: (value: T) => void;
  options: SegmentedOption<T>[];
  className?: string;
  size?: "md" | "sm";
  /** When true, items render as square icon toggles (used for list/grid). */
  iconOnly?: boolean;
  "aria-label"?: string;
}

export function SegmentedControl<T extends string = string>({
  value,
  onValueChange,
  options,
  className,
  size = "md",
  iconOnly = false,
  ...rest
}: SegmentedControlProps<T>) {
  const containerH = size === "sm" ? "h-9" : "h-11";
  const itemH = size === "sm" ? "h-7" : "h-9";
  const itemPad = iconOnly ? "px-0" : "px-3";
  const itemW = iconOnly ? (size === "sm" ? "w-7" : "w-9") : "";

  return (
    <div
      role="tablist"
      aria-label={rest["aria-label"]}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-[6px] border border-border bg-muted/25 p-1",
        containerH,
        className,
      )}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={opt.ariaLabel}
            onClick={() => onValueChange(opt.value)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-[6px]",
              "text-[14px] font-medium transition-colors duration-150 ease-out",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/15",
              "[&_svg]:size-4 [&_svg]:shrink-0",
              itemH,
              itemPad,
              itemW,
              isActive
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/35",
            )}
          >
            {opt.icon}
            {!iconOnly && <span>{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}