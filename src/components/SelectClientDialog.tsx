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
import { Search, Building2, ShieldAlert } from 'lucide-react';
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
  description = 'O Portal do Cliente só carrega dados de UM cliente por vez. Escolha qual obra de cliente deseja visualizar.',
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
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-muted">
              <ShieldAlert className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-[14px] font-semibold leading-tight">{title}</DialogTitle>
              <DialogDescription className="mt-1 text-[12px] leading-snug text-muted-foreground">
                {description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-5 pt-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente…"
              className="h-9 rounded-[6px] pl-9 text-[12px]"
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
                        'flex w-full items-center gap-3 rounded-[6px] px-3 py-2 text-left transition-colors',
                        isSelected
                          ? 'bg-accent text-accent-foreground'
                          : 'hover:bg-muted/60',
                      )}
                    >
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium">{client.name}</p>
                        {client.company && (
                          <p className="truncate font-mono-data text-[10px] text-muted-foreground">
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
            className="h-8 rounded-[6px] text-[12px]"
          >
            Cancelar
          </Button>
          <Button
            size="sm"
            disabled={!selectedId}
            onClick={handleConfirm}
            className="h-8 rounded-[6px] text-[12px]"
          >
            Visualizar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}