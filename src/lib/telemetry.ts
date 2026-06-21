import * as Sentry from "@sentry/react";
import posthog from 'posthog-js';

export function initTelemetry() {
  // Inicializamos em produção ou se explicitamente requerido
  if (import.meta.env.PROD) {
    const sentryDsn = import.meta.env.VITE_SENTRY_DSN;
    const postHogKey = import.meta.env.VITE_POSTHOG_KEY;

    if (sentryDsn) {
      Sentry.init({
        dsn: sentryDsn,
        integrations: [
          Sentry.browserTracingIntegration(),
          Sentry.replayIntegration({
            maskAllText: false,
            blockAllMedia: false,
          }),
        ],
        // Tracing
        tracesSampleRate: 1.0, // Em produção de alto volume, reduza para 0.2
        // Session Replay
        replaysSessionSampleRate: 0.1, // 10% de todas as sessões
        replaysOnErrorSampleRate: 1.0, // 100% das sessões com erro
      });
      console.log("🦇 Sentry telemetry active (Batman Mode)");
    }

    if (postHogKey) {
      posthog.init(postHogKey, {
        api_host: import.meta.env.VITE_POSTHOG_HOST || "https://us.i.posthog.com",
        loaded: (posthog) => {
          if (import.meta.env.DEV) posthog.debug();
        }
      });
      console.log("🦇 PostHog analytics active (Batman Mode)");
    }
  }
}
