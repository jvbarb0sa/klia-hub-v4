import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * SearchInput — campo de busca padrão do painel.
 *
 * - Altura: 44px (control-md)
 * - Radius: 6px
 * - Empty: bg-muted/20
 * - Border: border-border/70
 * - Focus: ring-2 ring-primary/15 border-primary/50 bg-background
 */

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "onChange"> {
  value: string;
  onValueChange: (value: string) => void;
  onClear?: () => void;
  showClear?: boolean;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onValueChange,
      onClear,
      showClear = true,
      placeholder = "Buscar...",
      className,
      ...props
    },
    ref,
  ) => {
    const hasValue = value.length > 0;
    return (
      <div
        className={cn(
          "group relative flex h-11 items-center rounded-[6px] border transition-colors duration-150 ease-out",
          "border-border/70",
          hasValue ? "bg-background" : "bg-muted/20",
          "focus-within:bg-background focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15",
          className,
        )}
      >
        <Search className="ml-3.5 h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
        <input
          ref={ref}
          type="search"
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            "flex-1 bg-transparent px-2.5 text-[14px] font-normal text-foreground outline-none",
            "placeholder:text-muted-foreground/45",
            "[&::-webkit-search-cancel-button]:appearance-none",
          )}
          {...props}
        />
        {showClear && hasValue ? (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={() => {
              onValueChange("");
              onClear?.();
            }}
            className="mr-2 flex h-6 w-6 items-center justify-center rounded-[6px] text-muted-foreground/60 transition-colors hover:bg-muted/40 hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    );
  },
);
SearchInput.displayName = "SearchInput";