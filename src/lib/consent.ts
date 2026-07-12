/**
 * Armazenamento e leitura do consentimento LGPD.
 * O banner (LgpdConsentBanner) grava aqui; a telemetria (telemetry.ts)
 * lê e reage a mudanças via CONSENT_CHANGED_EVENT — analytics só roda
 * com consentimento explícito do titular (Art. 7º, I, LGPD).
 */
const CONSENT_KEY = "klia-lgpd-consent-v2";

export const CONSENT_CHANGED_EVENT = "klia:consent-changed";

export type ConsentPreferences = {
  necessary: true;
  analytics: boolean;
};

type StoredConsent = {
  version: number;
  timestamp: number;
  consent: {
    necessary: boolean;
    analytics: boolean;
    /** presente apenas em registros v2 antigos */
    marketing?: boolean;
  };
};

export function getStoredConsent(): StoredConsent | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as StoredConsent;
    if (data && typeof data.version === "number" && data.consent) return data;
  } catch {
    return null;
  }
  return null;
}

export function hasAnalyticsConsent(): boolean {
  return getStoredConsent()?.consent.analytics === true;
}

export function storeConsent(prefs: ConsentPreferences) {
  try {
    const data: StoredConsent = {
      version: 3,
      timestamp: Date.now(),
      consent: prefs,
    };
    localStorage.setItem(CONSENT_KEY, JSON.stringify(data));
  } catch {
    // localStorage indisponível (ex.: modo privado) — segue sem persistir,
    // o que mantém analytics desligado por padrão.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT));
}
