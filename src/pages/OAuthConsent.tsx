import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { KliaLoader } from "@/components/loading/KliaLoader";

// Minimal typed shim for the beta supabase.auth.oauth namespace.
type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<{ data: any; error: any }>;
  approveAuthorization: (id: string) => Promise<{ data: any; error: any }>;
  denyAuthorization: (id: string) => Promise<{ data: any; error: any }>;
};
const oauth = (supabase.auth as unknown as { oauth: OAuthApi }).oauth;

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const authorizationId = params.get("authorization_id") ?? "";
  const [details, setDetails] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!authorizationId) {
        setError("Solicitação inválida: parâmetro authorization_id ausente.");
        return;
      }
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        const next = window.location.pathname + window.location.search;
        window.location.href = "/login?next=" + encodeURIComponent(next);
        return;
      }
      const { data, error } = await oauth.getAuthorizationDetails(authorizationId);
      if (!active) return;
      if (error) {
        setError(error.message);
        return;
      }
      const immediate = data?.redirect_url ?? data?.redirect_to;
      if (immediate && !data?.client) {
        window.location.href = immediate;
        return;
      }
      setDetails(data);
    })();
    return () => {
      active = false;
    };
  }, [authorizationId]);

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    const { data, error } = approve
      ? await oauth.approveAuthorization(authorizationId)
      : await oauth.denyAuthorization(authorizationId);
    if (error) {
      setBusy(false);
      setError(error.message);
      return;
    }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) {
      setBusy(false);
      setError("Servidor de autorização não retornou URL de retorno.");
      return;
    }
    window.location.href = target;
  }

  if (error) {
    return (
      <main className="min-h-[100dvh] flex items-center justify-center px-6 bg-background">
        <div className="w-full max-w-md rounded-[6px] border border-border bg-card p-6">
          <h1 className="text-[15px] font-semibold text-foreground">Não foi possível carregar esta autorização</h1>
          <p className="mt-2 text-[13px] text-muted-foreground">{error}</p>
        </div>
      </main>
    );
  }

  if (!details) {
    return <KliaLoader fullScreen text="Carregando autorização..." />;
  }

  const clientName = details.client?.name ?? "um aplicativo externo";

  return (
    <main className="min-h-[100dvh] flex items-center justify-center px-6 bg-background">
      <div className="w-full max-w-md rounded-[6px] border border-border bg-card p-6">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono-data mb-2">
          Autorização MCP
        </p>
        <h1 className="text-[18px] font-semibold text-foreground leading-tight">
          Conectar {clientName} à sua conta
        </h1>
        <p className="mt-3 text-[13px] text-muted-foreground leading-relaxed">
          Este aplicativo poderá acessar o KL Control como você, respeitando suas permissões e regras de visibilidade.
          Você pode revogar o acesso a qualquer momento.
        </p>

        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => decide(false)}
          >
            Negar
          </Button>
          <Button
            disabled={busy}
            onClick={() => decide(true)}
          >
            {busy ? "Confirmando..." : "Aprovar acesso"}
          </Button>
        </div>
      </div>
    </main>
  );
}