import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/ui/button';
import { SelectClientDialog } from '@/components/SelectClientDialog';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

/**
 * Bloqueio de tela cheia. Aparece quando o usuário (geralmente internal)
 * entra em /client/* sem ter escolhido qual cliente está simulando.
 * Cliente real com 1 vínculo nunca cai aqui — o vínculo é setado no login.
 */
export function SelectClientGate() {
  const { portalRoles, linkedClientIds, setActivePortal, setActiveClientId } = useAuth();
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);

  const isInternal = portalRoles.includes('internal');

  const handleSelect = (clientId: string) => {
    setActiveClientId(clientId);
  };

  const handleBackToInternal = () => {
    setActivePortal('internal');
    navigate('/internal/dashboard');
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-6">
      <div className="w-full max-w-md">
        <div className="rounded-[6px] border border-border bg-card p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-muted">
              <ShieldAlert className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[14px] font-semibold leading-tight text-foreground">
                Selecione um cliente
              </h1>
              <p className="mt-1 text-[12px] leading-snug text-muted-foreground">
                {isInternal
                  ? 'O Portal do Cliente só carrega dados de UM cliente por vez. Escolha qual cliente deseja visualizar antes de continuar.'
                  : 'Você tem acesso a mais de um cliente. Selecione qual deseja visualizar.'}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <Button
              size="sm"
              onClick={() => setDialogOpen(true)}
              className="h-9 rounded-[6px] text-[12px]"
            >
              Escolher cliente
            </Button>
            {isInternal && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBackToInternal}
                className="h-9 rounded-[6px] text-[12px]"
              >
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Voltar para Portal Interno
              </Button>
            )}
          </div>
        </div>
      </div>

      <SelectClientDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        allowedClientIds={isInternal ? undefined : linkedClientIds}
        onConfirm={handleSelect}
      />
    </div>
  );
}