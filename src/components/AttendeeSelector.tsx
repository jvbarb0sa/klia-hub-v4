import { useMemo, useState, useEffect } from 'react';
import { Search, X, Check } from 'lucide-react';
import { getTeamMembers } from '@/stores/teamStore';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface AttendeeSelectorProps {
  selected: string[];
  onChange: (ids: string[]) => void;
  className?: string;
}

const RECENTS_KEY = 'kl:attendee-recents';
const MAX_RECENTS = 5;

function loadRecents(): string[] {
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function initials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
}

export function AttendeeSelector({ selected, onChange, className }: AttendeeSelectorProps) {
  const members = getTeamMembers();
  const [query, setQuery] = useState('');
  const [recents, setRecents] = useState<string[]>(() => loadRecents());

  useEffect(() => {
    if (selected.length === 0) return;
    const next = [...selected, ...recents.filter((r) => !selected.includes(r))].slice(0, MAX_RECENTS);
    setRecents(next);
    try {
      localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
    } catch {
      /* noop */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected.join(',')]);

  function toggle(id: string) {
    onChange(
      selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]
    );
  }

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      q
        ? members.filter(
            (m) =>
              m.name.toLowerCase().includes(q) ||
              m.role?.toLowerCase().includes(q) ||
              m.email?.toLowerCase().includes(q)
          )
        : members,
    [members, q]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, typeof members>();
    for (const m of filtered) {
      const key = m.role?.trim() || 'Sem função';
      const arr = map.get(key) ?? [];
      arr.push(m);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  const recentMembers = useMemo(
    () => recents.map((id) => members.find((m) => m.id === id)).filter(Boolean) as typeof members,
    [recents, members]
  );

  const showRecents = !q && recentMembers.length > 0;

  if (members.length === 0) {
    return (
      <p className="text-xs text-muted-foreground py-2">
        Nenhum membro cadastrado na equipe.
      </p>
    );
  }

  function Row({ m }: { m: (typeof members)[number] }) {
    const active = selected.includes(m.id);
    return (
      <button
        type="button"
        onClick={() => toggle(m.id)}
        className={cn(
          'w-full flex items-center gap-2 rounded-md px-2 h-8 text-left transition-colors',
          active ? 'bg-foreground/[0.04]' : 'hover:bg-muted/60'
        )}
      >
        <div
          className={cn(
            'h-5 w-5 rounded-full flex items-center justify-center shrink-0 border',
            active ? 'bg-foreground text-background border-foreground' : 'bg-muted/40 border-border'
          )}
        >
          <span className="text-[9px] font-semibold">
            {active ? <Check className="h-3 w-3" /> : initials(m.name)}
          </span>
        </div>
        <span
          className={cn(
            'text-[12px] truncate flex-1',
            active ? 'text-foreground font-medium' : 'text-foreground'
          )}
        >
          {m.name}
        </span>
        <span className="text-[10px] text-muted-foreground truncate max-w-[40%]">{m.role}</span>
      </button>
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="relative">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar pessoa, função ou e-mail"
          className="w-full h-10 sm:h-8 pl-7 pr-7 text-[12px] rounded-md border border-border bg-background focus:outline-none focus:border-foreground/30"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-muted-foreground hover:text-foreground"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between text-[10px] uppercase tracking-wide text-muted-foreground/60">
        <span>
          {selected.length === 0
            ? 'Nenhum participante'
            : `${selected.length} participante${selected.length > 1 ? 's' : ''} adicionado${selected.length > 1 ? 's' : ''}`}
        </span>
        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-muted-foreground hover:text-foreground normal-case tracking-normal"
          >
            Limpar
          </button>
        )}
      </div>

      <ScrollArea className="max-h-56">
        <div className="space-y-3 pr-1">
          {showRecents && (
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground/50 px-1">
                Recentes
              </p>
              <div className="space-y-0.5">
                {recentMembers.map((m) => (
                  <Row key={`r-${m.id}`} m={m} />
                ))}
              </div>
            </div>
          )}

          {grouped.length === 0 && (
            <p className="text-[12px] text-muted-foreground px-1 py-2">Nenhum resultado.</p>
          )}

          {grouped.map(([role, list]) => (
            <div key={role} className="space-y-1">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground/50 px-1 flex items-center justify-between">
                <span>{role}</span>
                <span className="text-muted-foreground/40">{list.length}</span>
              </p>
              <div className="space-y-0.5">
                {list.map((m) => (
                  <Row key={m.id} m={m} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
