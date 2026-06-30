import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Shield, Settings2, Check, Cookie } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { 
  ResponsiveModal, 
  ResponsiveModalContent, 
  ResponsiveModalHeader, 
  ResponsiveModalTitle, 
  ResponsiveModalDescription 
} from "@/components/ui/responsive-modal";

const CONSENT_KEY = "klia-lgpd-consent-v2";

type LgpdConsentData = {
  version: number;
  timestamp: number;
  consent: {
    necessary: boolean;
    analytics: boolean;
    marketing: boolean;
  };
};

function getStoredConsent(): LgpdConsentData | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as LgpdConsentData;
    if (data && typeof data.version === "number") return data;
  } catch {
    return null;
  }
  return null;
}

function storeConsent(consent: LgpdConsentData["consent"]) {
  try {
    const data: LgpdConsentData = {
      version: 2,
      timestamp: Date.now(),
      consent,
    };
    localStorage.setItem(CONSENT_KEY, JSON.stringify(data));
  } catch {
    // silently fail
  }
}

export function LgpdConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  
  const [prefs, setPrefs] = useState({
    analytics: false,
    marketing: false,
  });

  useEffect(() => {
    const t = setTimeout(() => {
      const stored = getStoredConsent();
      if (!stored) {
        setVisible(true);
      } else {
        setPrefs({
          analytics: stored.consent.analytics,
          marketing: stored.consent.marketing,
        });
      }
    }, 800);
    return () => clearTimeout(t);
  }, []);

  function acceptAll() {
    storeConsent({
      necessary: true,
      analytics: true,
      marketing: true,
    });
    setVisible(false);
    setShowPreferences(false);
  }

  function acceptSelected() {
    storeConsent({
      necessary: true,
      analytics: prefs.analytics,
      marketing: prefs.marketing,
    });
    setVisible(false);
    setShowPreferences(false);
  }

  function rejectAll() {
    storeConsent({
      necessary: true,
      analytics: false,
      marketing: false,
    });
    setVisible(false);
    setShowPreferences(false);
  }

  return (
    <>
      {!visible && !showPreferences && (
        <Button
          variant="outline"
          size="icon"
          onClick={() => setShowPreferences(true)}
          className="fixed bottom-4 left-4 z-[9980] rounded-full shadow-md bg-background/80 backdrop-blur-sm border-border hover:bg-muted transition-all duration-300"
          aria-label="Preferências de Privacidade e Cookies"
        >
          <Shield className="w-4 h-4 text-foreground/70" />
        </Button>
      )}

      {visible && (
        <div
          role="dialog"
          aria-label="Aviso de privacidade e cookies"
          aria-live="polite"
          className={cn(
            "fixed bottom-0 left-0 right-0 z-[9990] p-4 pointer-events-none transition-opacity duration-500 ease-out",
            "sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-[420px]",
            showPreferences ? "opacity-0 select-none" : "opacity-100"
          )}
        >
        <div
          className={cn(
            "pointer-events-auto",
            "bg-card/95 backdrop-blur-xl border border-border rounded-2xl p-6",
            "shadow-[0_0_0_1px_hsl(var(--border)),0_8px_32px_-8px_rgba(0,0,0,0.1)]", // Mixed depth with flat border as requested
            "animate-in slide-in-from-bottom-8 fade-in duration-500 fill-mode-both"
          )}
        >
          <div className="flex items-start gap-4 mb-5">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Cookie className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground tracking-tight">Privacidade e Cookies</h3>
              <p className="text-[13.5px] text-muted-foreground leading-relaxed mt-1.5">
                Utilizamos cookies e tecnologias semelhantes para melhorar a sua experiência, analisar o tráfego e personalizar conteúdo. 
                Saiba mais em nossa{" "}
                <Link to="/politica-de-privacidade" className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm">
                  Política de Privacidade
                </Link>.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5 mt-6">
            <Button
              onClick={acceptAll}
              className="w-full sm:flex-1 h-10 font-medium"
            >
              Aceitar Todos
            </Button>
            <Button
              onClick={rejectAll}
              className="w-full sm:flex-1 h-10 font-medium"
            >
              Recusar
            </Button>
            <Button
              onClick={() => setShowPreferences(true)}
              variant="ghost"
              className="w-full sm:w-auto h-10 px-3 text-muted-foreground hover:text-foreground hover:bg-muted/50"
              aria-label="Personalizar preferências de cookies"
            >
              <Settings2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
      )}

      <ResponsiveModal open={showPreferences} onOpenChange={setShowPreferences}>
        <ResponsiveModalContent className="sm:max-w-[500px] p-0 overflow-hidden">
          <ResponsiveModalHeader className="px-6 pt-6 pb-2 text-left">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <ResponsiveModalTitle className="text-xl">Preferências de Privacidade</ResponsiveModalTitle>
            </div>
            <ResponsiveModalDescription className="text-sm">
              Gerencie como utilizamos seus dados e cookies. Suas escolhas serão aplicadas imediatamente e mantidas por 1 ano.
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>

          <div className="px-6 py-4 space-y-1">
            <div className="flex items-start justify-between gap-4 py-4 border-b border-border/50">
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-foreground">Estritamente Necessários</h4>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Sempre Ativos</span>
                </div>
                <p className="text-[13px] text-muted-foreground leading-relaxed">
                  Cookies fundamentais para o funcionamento da plataforma, como autenticação de sessão e segurança. Não podem ser desativados.
                </p>
              </div>
              <div className="pt-0.5 pointer-events-none">
                <Switch checked={true} />
              </div>
            </div>

            <div className="flex items-start justify-between gap-4 py-4 border-b border-border/50 group">
              <div className="flex-1 space-y-1.5">
                <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">Desempenho e Analytics</h4>
                <p className="text-[13px] text-muted-foreground leading-relaxed">
                  Ajudam-nos a entender como você interage com a plataforma, analisando estatísticas de uso anonimizadas para melhorar nossos serviços.
                </p>
              </div>
              <div className="pt-0.5">
                <Switch 
                  checked={prefs.analytics} 
                  onCheckedChange={(c) => setPrefs(prev => ({ ...prev, analytics: c }))} 
                />
              </div>
            </div>

            <div className="flex items-start justify-between gap-4 py-4 group">
              <div className="flex-1 space-y-1.5">
                <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">Marketing e Comunicação</h4>
                <p className="text-[13px] text-muted-foreground leading-relaxed">
                  Utilizados para entregar campanhas direcionadas e comunicações mais relevantes baseadas em seus interesses e navegação.
                </p>
              </div>
              <div className="pt-0.5">
                <Switch 
                  checked={prefs.marketing} 
                  onCheckedChange={(c) => setPrefs(prev => ({ ...prev, marketing: c }))} 
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 p-6 bg-muted/20 border-t border-border/50">
            <Button onClick={() => setShowPreferences(false)} variant="outline" className="w-full sm:w-auto h-10">
              Cancelar
            </Button>
            <Button onClick={acceptSelected} className="w-full sm:w-auto h-10 gap-2">
              <Check className="w-4 h-4" />
              Salvar Preferências
            </Button>
          </div>
        </ResponsiveModalContent>
      </ResponsiveModal>
    </>
  );
}
