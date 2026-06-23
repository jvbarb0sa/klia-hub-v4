import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useClientsQuery } from '@/hooks/useSupabaseData';
import { Search, Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SelectClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Lista filtrada (ex: linkedClientIds para cliente real com múltiplos vínculos). */
  allowedClientIds?: string[];
  onConfirm: (clientId: string) => void;
  title?: string;
  description?: string;
}

export function SelectClientDialog({
  open,
  onOpenChange,
  allowedClientIds,
  onConfirm,
  title = 'Visualizar como cliente',
  description = 'Escolha o cliente que deseja visualizar.',
}: SelectClientDialogProps) {
  const { data: clients = [], isLoading } = useClientsQuery();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSearch('');
      setSelectedId(null);
    }
  }, [open]);

  const filtered = useMemo(() => {
    let list = clients;
    if (allowedClientIds) list = list.filter(c => allowedClientIds.includes(c.id));
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        c => c.name.toLowerCase().includes(q) || c.company?.toLowerCase().includes(q),
      );
    }
    return list;
  }, [clients, allowedClientIds, search]);

  const handleConfirm = () => {
    if (!selectedId) return;
    onConfirm(selectedId);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-[6px] p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="text-[14px] font-semibold leading-tight">{title}</DialogTitle>
          <DialogDescription className="mt-1 text-[12px] leading-snug text-muted-foreground">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="px-5 pt-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente…"
              className="h-10 rounded-md pl-9 text-[13px] bg-background border-border focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary transition-all duration-200"
            />
          </div>
        </div>

        <div className="max-h-[320px] overflow-auto px-2 py-3">
          {isLoading ? (
            <div className="px-3 py-6 text-center text-[12px] text-muted-foreground">Carregando…</div>
          ) : filtered.length === 0 ? (
            <div className="px-3 py-6 text-center text-[12px] text-muted-foreground">Nenhum cliente encontrado.</div>
          ) : (
            <ul className="space-y-0.5">
              {filtered.map(client => {
                const isSelected = selectedId === client.id;
                return (
                  <li key={client.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(client.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-all duration-200 border',
                        isSelected
                          ? 'bg-primary/10 border-primary/20 shadow-sm'
                          : 'border-transparent hover:bg-muted/80 hover:border-border/50',
                      )}
                    >
                      <div className={cn(
                        "flex items-center justify-center w-8 h-8 rounded-md shrink-0 transition-colors",
                        isSelected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                      )}>
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={cn(
                          "truncate text-[13px] transition-colors",
                          isSelected ? "font-semibold text-primary" : "font-medium text-foreground"
                        )}>{client.name}</p>
                        {client.company && (
                          <p className="truncate font-mono-data text-[11px] text-muted-foreground mt-0.5">
                            {client.company}
                          </p>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <DialogFooter className="border-t border-border px-5 py-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-10 sm:h-8 rounded-[6px] text-[12px]"
          >
            Cancelar
          </Button>
          <Button
            size="sm"
            disabled={!selectedId}
            onClick={handleConfirm}
            className="h-10 sm:h-8 rounded-[6px] text-[12px]"
          >
            Visualizar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}