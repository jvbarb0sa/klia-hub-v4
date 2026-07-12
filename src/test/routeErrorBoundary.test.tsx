import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';

vi.mock('@sentry/react', () => ({ captureException: vi.fn() }));
import * as Sentry from '@sentry/react';

function Boom(): JSX.Element {
  throw new Error('explodiu de proposito');
}

describe('RouteErrorBoundary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('captura o erro e mostra o fallback, sem derrubar o que está fora dele', () => {
    render(
      <div>
        <nav>MENU DO APP</nav>
        <RouteErrorBoundary resetKey="/a">
          <Boom />
        </RouteErrorBoundary>
      </div>,
    );
    // o shell (menu) SOBREVIVE — este é o ponto do boundary por rota
    expect(screen.getByText('MENU DO APP')).toBeInTheDocument();
    expect(screen.getByText('Esta tela não pôde ser carregada')).toBeInTheDocument();
  });

  it('reporta o erro ao Sentry (antes os erros de render eram perdidos)', () => {
    render(
      <RouteErrorBoundary resetKey="/a">
        <Boom />
      </RouteErrorBoundary>,
    );
    expect(Sentry.captureException).toHaveBeenCalledOnce();
    expect((Sentry.captureException as any).mock.calls[0][0].message).toBe('explodiu de proposito');
  });

  it('renderiza os filhos normalmente quando não há erro', () => {
    render(
      <RouteErrorBoundary resetKey="/a">
        <p>conteudo ok</p>
      </RouteErrorBoundary>,
    );
    expect(screen.getByText('conteudo ok')).toBeInTheDocument();
  });
});
