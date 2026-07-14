import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * O O.M.N.I. precisa renderizar mesmo com o banco "vazio" — que é exatamente o
 * estado de quem ainda não aplicou as migrations. Um centro de comando que
 * quebra a tela quando a tabela não existe é pior que não ter centro nenhum:
 * você só descobre no dia do incidente.
 */

// Supabase: consultas devolvem erro/vazio, RPCs não existem. O pior cenário real.
vi.mock('@/integrations/supabase/client', () => {
  const result = { data: null, error: { message: 'relation does not exist' }, count: null };
  const chain: Record<string, unknown> = {};
  const proxy: unknown = new Proxy(chain, {
    get(_t, prop) {
      if (prop === 'then') return undefined; // não é thenable até o await final
      return () => proxy;
    },
  });
  const query = () =>
    new Proxy(
      {},
      {
        get(_t, prop) {
          if (prop === 'then')
            return (resolve: (v: unknown) => void) => resolve(result);
          return () => query();
        },
      },
    );

  return {
    supabase: {
      from: () => query(),
      rpc: () => Promise.resolve(result),
      channel: () => ({
        on: function () {
          return this;
        },
        subscribe: function () {
          return this;
        },
        track: () => Promise.resolve(),
        presenceState: () => ({}),
      }),
      removeChannel: () => {},
    },
  };
});

vi.mock('@/components/AuthProvider', () => ({
  useAuth: () => ({
    user: { id: 'admin-1', email: 'joao@klia.com' },
    profile: { full_name: 'João' },
    internalAccessLevel: 'admin',
    activePortal: 'internal',
    loading: false,
    setActivePortal: vi.fn(),
    setActiveClientId: vi.fn(),
  }),
}));

import OmniHQ from '@/pages/internal/OmniHQ';

function renderOmni() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/internal/hq']}>
        <OmniHQ />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('O.M.N.I.', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renderiza sem quebrar quando as migrations ainda não foram aplicadas', () => {
    expect(() => renderOmni()).not.toThrow();
    expect(screen.getByText('O.M.N.I.')).toBeInTheDocument();
  });
});
