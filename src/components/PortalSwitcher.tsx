import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { flushSync } from 'react-dom';
import { useAuth } from '@/components/AuthProvider';
import { SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { ArrowLeftRight, Users } from 'lucide-react';
import { SelectClientDialog } from '@/components/SelectClientDialog';
import { useClientsQuery } from '@/hooks/useSupabaseData';

export default function PortalSwitcher({ collapsed = false }: { collapsed?: boolean }) {
  const {
    activePortal,
    setActivePortal,
    linkedClientIds,
    setActiveClientId,
    internalAccessLevel,
  } = useAuth();
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const { data: clients = [] } = useClientsQuery();

  const isAdmin = internalAccessLevel === 'admin';
  const isClient = activePortal === 'client';

  // ⚠️ Trava de Segurança P0: Só exibe o switcher se for Admin (ou se for cliente puro com vários vínculos)
  // Admins sempre podem ver, clientes comuns só se tiverem mais de 1 empresa.
  if (!isAdmin && linkedClientIds.length <= 1) return null;

  const targetPortal = activePortal === 'internal' ? 'client' : 'internal';
  const label = targetPortal === 'client' ? 'Portal Cliente' : 'Portal Interno';

  // Se for Admin, ele pode ver a lista inteira (ignorando vínculos)
  const canPickClient = isClient && (isAdmin || linkedClientIds.length > 1);

  const readLastClientId = (): string | null => {
    try {
      return localStorage.getItem('kl:lastClientId');
    } catch {
      return null;
    }
  };

  const isValidClientId = (id: string | null): id is string => {
    if (!id) return false;
    if (!clients.some((c) => c.id === id)) return false;
    // Admins podem ver qualquer cliente, não precisam de vínculo direto.
    if (!isAdmin && !linkedClientIds.includes(id)) return false;
    return true;
  };

  const handleSwitch = () => {
    if (targetPortal === 'client') {
      // Cliente real com vínculo único: pula o dialog.
      if (!isAdmin && linkedClientIds.length === 1) {
        flushSync(() => {
          setActiveClientId(linkedClientIds[0]);
          setActivePortal('client');
        });
        navigate('/client/projects');
        return;
      }
      // Último cliente escolhido ainda é acessível: entra direto.
      const lastId = readLastClientId();
      if (isValidClientId(lastId)) {
        flushSync(() => {
          setActiveClientId(lastId);
          setActivePortal('client');
        });
        navigate('/client/projects');
        return;
      }
      // Internal OU cliente com múltiplos vínculos: exige escolha explícita.
      setDialogOpen(true);
      return;
    }

    // Voltando para portal interno.
    flushSync(() => {
      setActivePortal('internal');
    });
    navigate('/internal/dashboard');
  };

  const handleConfirmClient = (clientId: string) => {
    try {
      localStorage.setItem('kl:lastClientId', clientId);
    } catch {
      // ignore
    }
    flushSync(() => {
      setActiveClientId(clientId);
      setActivePortal('client');
    });
    navigate('/client/projects');
  };

  const handleSwitchClient = () => {
    // Força passar pelo gate: limpa activeClientId; o ClientLayout renderiza <SelectClientGate/>.
    try {
      localStorage.removeItem('kl:lastClientId');
    } catch {
      // ignore
    }
    setActiveClientId(null);
  };

  return (
    <>
      <SidebarMenuItem>
        <SidebarMenuButton asChild>
          <button
            onClick={handleSwitch}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-[12.5px] font-medium transition-colors duration-150 hover:bg-[rgba(255,255,255,0.06)] hover:text-white outline-none"
            style={{ color: 'rgba(255,255,255,0.6)' }}
          >
            <ArrowLeftRight className="h-4 w-4 shrink-0" style={{ opacity: 0.8 }} />
            {!collapsed && <span className="truncate">Ir para {label}</span>}
          </button>
        </SidebarMenuButton>
      </SidebarMenuItem>

      {canPickClient && (
        <SidebarMenuItem>
          <SidebarMenuButton asChild>
            <button
              onClick={handleSwitchClient}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-[12.5px] font-medium transition-colors duration-150 hover:bg-[rgba(255,255,255,0.06)] hover:text-white outline-none"
              style={{ color: 'rgba(255,255,255,0.6)' }}
            >
              <Users className="h-4 w-4 shrink-0" style={{ opacity: 0.8 }} />
              {!collapsed && <span className="truncate">Trocar cliente</span>}
            </button>
          </SidebarMenuButton>
        </SidebarMenuItem>
      )}

      <SelectClientDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        allowedClientIds={isAdmin ? undefined : linkedClientIds}
        onConfirm={handleConfirmClient}
      />
    </>
  );
}
