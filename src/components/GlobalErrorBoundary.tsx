import { Component, ErrorInfo, ReactNode } from "react";
import * as Sentry from "@sentry/react";
import { AlertTriangle, RefreshCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class GlobalErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Antes isto era só um console.error com um comentário dizendo "você também
    // poderia logar no Sentry" — ou seja, o Sentry estava configurado e pago, mas
    // NENHUM erro de renderização chegava nele. Agora chega.
    Sentry.captureException(error, {
      extra: { componentStack: errorInfo.componentStack },
      tags: { boundary: "global" },
      level: "fatal",
    });
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 bg-background text-center animate-in fade-in duration-500">
          <div className="h-16 w-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-6">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2 tracking-tight">Ops, algo deu errado!</h1>
          <p className="text-muted-foreground text-sm max-w-md mb-8 leading-relaxed">
            Nossa plataforma encontrou um erro inesperado de renderização. Nossa equipe de engenharia já foi notificada. Por favor, tente recarregar a página para continuar.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <Button onClick={() => window.location.reload()} className="gap-2 h-11 px-6">
              <RefreshCcw className="h-4 w-4" />
              Recarregar Plataforma
            </Button>
            <Button 
              variant="outline" 
              onClick={() => {
                window.location.href = '/login';
              }}
              className="gap-2 h-11 px-6"
            >
              <Home className="h-4 w-4" />
              Voltar ao Início
            </Button>
          </div>
          
          {import.meta.env.DEV && this.state.error && (
            <div className="mt-8 text-left bg-muted/50 p-4 rounded-xl border border-border max-w-3xl w-full overflow-auto shadow-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Detalhes do Erro (Apenas Dev)</h3>
              <p className="font-mono text-xs text-destructive whitespace-pre-wrap">
                {this.state.error.toString()}
              </p>
              <p className="font-mono text-[10px] text-muted-foreground mt-2 whitespace-pre-wrap opacity-70">
                {this.state.error.stack}
              </p>
            </div>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}
