import { createRoot } from "react-dom/client";
// Fontes auto-hospedadas — sem hotlink para o Google (performance + LGPD).
// Inter Variable = interface. IBM Plex Mono = dados tabulares (.font-mono-data).
import "@fontsource-variable/inter/wght.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import "./index.css";
import "./lib/gsapSetup";
import { initTelemetry } from "./lib/telemetry";

// Inicializa telemetria (Modo Batman: Observabilidade Nível Deus)
initTelemetry();

// PWA: Prevent service worker interference in Lovable preview/iframe
const isInIframe = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

const isPreviewHost =
  window.location.hostname.includes("id-preview--") ||
  window.location.hostname.includes("lovableproject.com");

if (isPreviewHost || isInIframe) {
  navigator.serviceWorker?.getRegistrations().then((registrations) => {
    registrations.forEach((r) => r.unregister());
  });
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found");
}

const root = createRoot(rootElement);

const missingBackendConfig = [
  !import.meta.env.VITE_SUPABASE_URL ? "VITE_SUPABASE_URL" : null,
  !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ? "VITE_SUPABASE_PUBLISHABLE_KEY" : null,
].filter(Boolean) as string[];

const renderBootError = ({
  title,
  message,
  details,
  redirectTo,
}: {
  title: string;
  message: string;
  details?: string[];
  redirectTo?: string;
}) => {
  if (redirectTo && window.location.pathname !== redirectTo) {
    window.setTimeout(() => {
      window.location.replace(redirectTo);
    }, 250);
  }

  root.render(
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <main className="w-full max-w-xl rounded-[6px] border border-border bg-card p-6 sm:p-7">
        <div className="space-y-3">
          <p className="text-[11px] font-mono-data uppercase tracking-wider text-muted-foreground">
            Inicialização interrompida
          </p>
          <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          <p className="text-sm leading-6 text-muted-foreground">{message}</p>
          {redirectTo && window.location.pathname !== redirectTo && (
            <p className="text-sm leading-6 text-muted-foreground">
              Redirecionando automaticamente para o login...
            </p>
          )}
        </div>

        {details && details.length > 0 && (
          <div className="mt-5 rounded-[6px] border border-border bg-secondary/50 px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Itens ausentes
            </p>
            <ul className="mt-2 space-y-1 text-sm text-foreground">
              {details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-10 items-center justify-center rounded-[6px] bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
          >
            Tentar novamente
          </button>
          <a
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-[6px] border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Ir para login
          </a>
        </div>
      </main>
    </div>,
  );
};

if (missingBackendConfig.length > 0) {
  console.error(
    `Missing Lovable Cloud config at boot: ${missingBackendConfig.join(", ")}`,
  );
  renderBootError({
    title: "Configuração do backend indisponível",
    message:
      "Esta publicação foi iniciada sem a configuração necessária do backend. Recarregue a página ou publique novamente o app para restaurar o acesso.",
    details: missingBackendConfig,
    redirectTo: "/login",
  });
} else {
  import("./App.tsx")
    .then(({ default: App }) => {
      root.render(<App />);
    })
    .catch((error) => {
      console.error(error);
      renderBootError({
        title: "Falha ao iniciar o aplicativo",
        message:
          "O app não conseguiu concluir a inicialização. Recarregue a página. Se o problema continuar, publique novamente para gerar um novo build.",
      });
    });
}
