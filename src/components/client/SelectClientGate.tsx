import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { useClientsQuery } from '@/hooks/useSupabaseData';
import { Input } from '@/components/ui/input';
import { Search, ChevronRight, ArrowLeft, CornerDownLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import iconKl from '@/assets/icon-kl.svg';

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
    try {
      localStorage.setItem('kl:lastClientId', clientId);
    } catch {
      // storage indisponível (modo privado, cota etc.) — segue sem persistir
    }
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
    ? 'Escolha qual cliente deseja visualizar agora.'
    : 'Você tem acesso a mais de uma conta.';
  const total = allowedClientIds ? allowedClientIds.length : clients.length;

  return (
    <div className="relative flex min-h-[100dvh] items-start justify-center overflow-hidden bg-background px-6 pt-[12vh]">
      {/* Brand watermark: marca KL sutil no canto, sem decoração extra */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] opacity-[0.025]"
        style={{
          backgroundImage: `url(${iconKl})`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          backgroundSize: 'contain',
        }}
      />

      <div className="relative w-full max-w-lg">
        <header className="mb-5">
          <div className="flex items-center gap-2.5">
            <img src={iconKl} alt="" aria-hidden className="h-5 w-5" />
            <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              KL Control · Portal do Cliente
            </span>
          </div>
          <h1 className="mt-4 text-[22px] font-semibold leading-[1.1] tracking-[-0.02em] text-foreground">
            {title}
          </h1>
          <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">{subtitle}</p>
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

        <div className="mt-3 flex items-center justify-between px-1">
          <span className="text-[11px] text-muted-foreground">
            {isLoading
              ? 'Carregando…'
              : `${filtered.length} de ${total} ${total === 1 ? 'cliente' : 'clientes'}`}
          </span>
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-[11px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Limpar
            </button>
          )}
        </div>

        <div className="mt-2 overflow-hidden rounded-[6px] border border-border bg-card">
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
                        'group relative flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors',
                        isActive ? 'bg-muted/60' : 'hover:bg-muted/40',
                      )}
                    >
                      {/* monograma KL como avatar tipográfico, identidade silenciosa */}
                      <div
                        className={cn(
                          'flex h-10 w-10 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-[6px] border border-border bg-background text-[10px] font-semibold uppercase tracking-[0.04em] text-foreground/70 transition-colors',
                          isActive && 'border-foreground/30 text-foreground',
                        )}
                      >
                        {(client.company || client.name).slice(0, 2)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-foreground">
                          {client.name}
                        </p>
                        {client.company && (
                          <p className="truncate text-[11px] text-muted-foreground">
                            {client.company}
                          </p>
                        )}
                      </div>
                      {isActive ? (
                        <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-foreground/70" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="mt-5 flex items-center justify-between text-[11px] text-muted-foreground">
          {isInternal ? (
            <button
              type="button"
              onClick={handleBackToInternal}
              className="inline-flex items-center gap-1.5 rounded-[6px] py-0.5 transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" />
              Voltar ao Portal Interno
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            <span>navegar</span>
            <span className="px-0.5 text-muted-foreground/40">·</span>
            <Kbd>↵</Kbd>
            <span>abrir</span>
            {isInternal && (
              <>
                <span className="px-0.5 text-muted-foreground/40">·</span>
                <Kbd>esc</Kbd>
              </>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[4px] border border-border bg-muted/50 px-1 font-mono-data text-[10px] font-medium text-foreground/70">
      {children}
    </kbd>
  );
}