import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { useClientsQuery } from '@/hooks/useSupabaseData';
import { Input } from '@/components/ui/input';
import { Search, ChevronRight, ArrowLeft, CornerDownLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Tela de gate para escolha do cliente ao entrar em /client/*.
 * Refino editorial: picker inline (sem dialog intermediário), sem CTA decorativo,
 * sem ícone-quadrado. Navegação por teclado (↑↓ Enter Esc).
 */
export function SelectClientGate() {
  const { portalRoles, linkedClientIds, setActivePortal, setActiveClientId } = useAuth();
  const navigate = useNavigate();
  const { data: clients = [], isLoading } = useClientsQuery();
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const isInternal = portalRoles.includes('internal');
  const allowedClientIds = isInternal ? undefined : linkedClientIds;

  const filtered = useMemo(() => {
    let list = clients;
    if (allowedClientIds) list = list.filter((c) => allowedClientIds.includes(c.id));
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) => c.name.toLowerCase().includes(q) || c.company?.toLowerCase().includes(q),
      );
    }
    return list;
  }, [clients, allowedClientIds, search]);

  useEffect(() => {
    setActiveIndex(0);
  }, [search, filtered.length]);

  const handleSelect = (clientId: string) => {
    setActiveClientId(clientId);
  };

  const handleBackToInternal = () => {
    setActivePortal('internal');
    navigate('/internal/dashboard');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const c = filtered[activeIndex];
      if (c) handleSelect(c.id);
    } else if (e.key === 'Escape' && isInternal) {
      e.preventDefault();
      handleBackToInternal();
    }
  };

  const title = isInternal ? 'Selecionar cliente' : 'Escolher conta';
  const subtitle = isInternal
    ? 'Escolha o cliente que deseja visualizar.'
    : 'Você tem acesso a mais de uma conta.';

  return (
    <div className="flex min-h-[100dvh] items-start justify-center bg-background px-6 pt-[14vh]">
      <div className="w-full max-w-lg">
        <header className="mb-4">
          <h1 className="text-[15px] font-semibold leading-tight text-foreground">{title}</h1>
          <p className="mt-1 text-[12px] leading-snug text-muted-foreground">{subtitle}</p>
        </header>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Buscar cliente…"
            className="h-9 rounded-[6px] pl-9 text-[12px]"
          />
        </div>

        <div className="mt-3 overflow-hidden rounded-[6px] border border-border bg-card">
          {isLoading ? (
            <div className="px-3 py-8 text-center text-[12px] text-muted-foreground">Carregando…</div>
          ) : filtered.length === 0 ? (
            <div className="px-3 py-8 text-center text-[12px] text-muted-foreground">
              Nenhum cliente encontrado.
            </div>
          ) : (
            <ul ref={listRef} className="max-h-[52vh] divide-y divide-border overflow-auto">
              {filtered.map((client, i) => {
                const isActive = i === activeIndex;
                return (
                  <li key={client.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(client.id)}
                      onMouseEnter={() => setActiveIndex(i)}
                      className={cn(
                        'group flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors',
                        isActive ? 'bg-muted/60' : 'hover:bg-muted/40',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-foreground">
                          {client.name}
                        </p>
                        {client.company && (
                          <p className="truncate font-mono-data text-[11px] text-muted-foreground">
                            {client.company}
                          </p>
                        )}
                      </div>
                      {isActive ? (
                        <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="mt-4 flex items-center justify-between text-[11px] text-muted-foreground">
          {isInternal ? (
            <button
              type="button"
              onClick={handleBackToInternal}
              className="inline-flex items-center gap-1 rounded-[6px] px-1 py-0.5 transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" />
              Voltar ao Portal Interno
            </button>
          ) : (
            <span />
          )}
          <span className="font-mono-data">↑↓ navegar · ↵ abrir{isInternal ? ' · esc voltar' : ''}</span>
        </footer>
      </div>
    </div>
  );
}