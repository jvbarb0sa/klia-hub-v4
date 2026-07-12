import * as Sentry from "@sentry/react";
import posthog from "posthog-js";
import { hasAnalyticsConsent, CONSENT_CHANGED_EVENT } from "./consent";

let posthogStarted = false;

function startPosthog(postHogKey: string) {
  if (posthogStarted) {
    posthog.opt_in_capturing();
    return;
  }
  posthog.init(postHogKey, {
    api_host: import.meta.env.VITE_POSTHOG_HOST || "https://us.i.posthog.com",
    loaded: (ph) => {
      if (import.meta.env.DEV) ph.debug();
    },
  });
  posthogStarted = true;
}

export function initTelemetry() {
  // Inicializamos em produção ou se explicitamente requerido
  if (!import.meta.env.PROD) return;

  const sentryDsn = import.meta.env.VITE_SENTRY_DSN;
  const postHogKey = import.meta.env.VITE_POSTHOG_KEY;

  // Sentry: monitoramento de erros e estabilidade — legítimo interesse
  // (Art. 7º, IX, LGPD). Replays com texto mascarado e mídia bloqueada
  // para não capturar dados pessoais.
  if (sentryDsn) {
    Sentry.init({
      dsn: sentryDsn,
      integrations: [
        Sentry.browserTracingIntegration(),
        Sentry.replayIntegration({
          maskAllText: true,
          blockAllMedia: true,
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

  // PostHog: analytics de produto — exige consentimento (Art. 7º, I, LGPD).
  // Só liga se o titular aceitou no banner; reage se ele mudar de ideia.
  if (postHogKey) {
    if (hasAnalyticsConsent()) {
      startPosthog(postHogKey);
      console.log("🦇 PostHog analytics active (Batman Mode)");
    }

    window.addEventListener(CONSENT_CHANGED_EVENT, () => {
      if (hasAnalyticsConsent()) {
        startPosthog(postHogKey);
      } else if (posthogStarted) {
        posthog.opt_out_capturing();
      }
    });
  }
}
