/**
 * LgpdConsentBanner
 *
 * Banner de consentimento de cookies/dados conforme LGPD.
 * Aparece uma única vez para usuários que ainda não consentiram.
 * Salva o consentimento em localStorage.
 *
 * Uso: coloque <LgpdConsentBanner /> próximo da raiz do app (App.tsx).
 */

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Shield, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CONSENT_KEY = "klia-lgpd-consent-v1";

type ConsentState = "pending" | "accepted" | "dismissed";

function getStoredConsent(): ConsentState {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    if (v === "accepted" || v === "dismissed") return v;
  } catch {
    // localStorage indisponível (modo privado restrito)
  }
  return "pending";
}

function storeConsent(state: "accepted" | "dismissed") {
  try {
    localStorage.setItem(CONSENT_KEY, state);
  } catch {
    // silently fail
  }
}

export function LgpdConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Delay para não bloquear a renderização inicial
    const t = setTimeout(() => {
      if (getStoredConsent() === "pending") setVisible(true);
    }, 800);
    return () => clearTimeout(t);
  }, []);

  function accept() {
    storeConsent("accepted");
    setVisible(false);
  }

  function reject() {
    storeConsent("dismissed");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Aviso de privacidade e cookies"
      aria-live="polite"
      className={cn(
        "fixed bottom-0 left-0 right-0 z-[9999] px-4 pb-4 pt-0 pointer-events-none",
        "sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-sm"
      )}
    >
      <div
        className={cn(
          "pointer-events-auto",
          "bg-card border border-border rounded-xl p-4",
          "shadow-[0_0_0_1px_hsl(var(--border))]", // flat border depth
          "animate-in slide-in-from-bottom-4 fade-in duration-300"
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-foreground/5 border border-border flex items-center justify-center flex-shrink-0">
              <Shield className="h-3.5 w-3.5 text-foreground/70" />
            </div>
            <p className="text-[13px] font-semibold text-foreground">Privacidade e Dados</p>
          </div>
          <button
            onClick={reject}
            aria-label="Fechar aviso de privacidade"
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Body */}
        <p className="text-[12px] text-muted-foreground leading-relaxed mb-4">
          Usamos armazenamento local para manter sua sessão e preferências.
          Não usamos cookies de rastreamento. Confira nossa{" "}
          <Link
            to="/politica-de-privacidade"
            className="text-foreground underline underline-offset-2 hover:text-primary transition-colors"
          >
            Política de Privacidade
          </Link>{" "}
          e nossos{" "}
          <Link
            to="/termos-de-uso"
            className="text-foreground underline underline-offset-2 hover:text-primary transition-colors"
          >
            Termos de Uso
          </Link>.
        </p>

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            onClick={reject}
            variant="outline"
            size="sm"
            className="flex-1 h-8 text-xs"
          >
            Recusar
          </Button>
          <Button
            onClick={accept}
            size="sm"
            className="flex-1 h-8 text-xs font-semibold"
          >
            Aceitar
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground/70 text-center mt-2">
          Apenas armazenamento essencial é usado mesmo sem aceitação.
        </p>
      </div>
    </div>
  );
}
