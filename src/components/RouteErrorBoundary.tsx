import { Component, type ErrorInfo, type ReactNode } from 'react';
import * as Sentry from '@sentry/react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children?: ReactNode;
  /** Muda quando a rota muda: reseta o boundary ao navegar para outra tela. */
  resetKey?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Boundary de rota — fica DENTRO do layout, envolvendo só o <Outlet />.
 *
 * Sem ele, um erro em qualquer página escapa até o GlobalErrorBoundary e derruba
 * o app inteiro: sidebar, navegação e cabeçalho somem, e o usuário só pode
 * recarregar. Aqui o shell sobrevive — dá para navegar para outra tela ou tentar
 * de novo sem perder a sessão.
 */
export class RouteErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, error: null };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // O GlobalErrorBoundary só fazia console.error — os erros de render nunca
    // chegavam ao Sentry, apesar de ele estar configurado.
    Sentry.captureException(error, {
      extra: { componentStack: errorInfo.componentStack },
      tags: { boundary: 'route' },
    });
    console.error('Erro na rota:', error, errorInfo);
  }

  public componentDidUpdate(prev: Props) {
    // Navegou para outra tela: limpa o erro para a nova rota poder renderizar.
    if (this.state.hasError && prev.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  private retry = () => this.setState({ hasError: false, error: null });

  public render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        <div className="panel max-w-md p-6 text-center">
          <AlertTriangle className="mx-auto mb-3 h-5 w-5 text-destructive" aria-hidden />
          <h2 className="text-[15px] font-semibold text-foreground">Esta tela não pôde ser carregada</h2>
          <p className="mt-1.5 t-body text-muted-foreground">
            O resto do sistema continua funcionando — use o menu para ir a outra tela, ou tente novamente.
          </p>

          <Button onClick={this.retry} size="sm" className="mt-5 gap-2">
            <RefreshCcw className="h-3.5 w-3.5" />
            Tentar novamente
          </Button>

          {import.meta.env.DEV && this.state.error && (
            <pre className="mt-5 max-h-40 overflow-auto rounded-[6px] border border-border bg-secondary p-3 text-left font-mono-data text-[11px] text-destructive">
              {this.state.error.message}
            </pre>
          )}
        </div>
      </div>
    );
  }
}
