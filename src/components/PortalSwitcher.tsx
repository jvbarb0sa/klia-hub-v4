import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { flushSync } from 'react-dom';
import { useAuth } from '@/components/AuthProvider';
import { SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { ArrowLeftRight } from 'lucide-react';
import { SelectClientDialog } from '@/components/SelectClientDialog';

export default function PortalSwitcher({ collapsed = false }: { collapsed?: boolean }) {
  const {
    portalRoles,
    activePortal,
    setActivePortal,
    linkedClientIds,
    setActiveClientId,
  } = useAuth();
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);

  if (portalRoles.length <= 1) return null;

  const targetPortal = activePortal === 'internal' ? 'client' : 'internal';
  const label = targetPortal === 'client' ? 'Portal Cliente' : 'Portal Interno';

  const isInternal = portalRoles.includes('internal');

  const handleSwitch = () => {
    if (targetPortal === 'client') {
      // Cliente real com vínculo único: pula o dialog (já tem activeClientId).
      if (!isInternal && linkedClientIds.length === 1) {
        flushSync(() => {
          setActiveClientId(linkedClientIds[0]);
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
    flushSync(() => {
      setActiveClientId(clientId);
      setActivePortal('client');
    });
    navigate('/client/projects');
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

      <SelectClientDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        allowedClientIds={isInternal ? undefined : linkedClientIds}
        onConfirm={handleConfirmClient}
      />
    </>
  );
}
