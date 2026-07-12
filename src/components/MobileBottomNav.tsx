import { useState } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { flushSync } from 'react-dom';
import { cn } from '@/lib/utils';
import {
  Home, LayoutGrid, MoreHorizontal, ShieldCheck, User, Users, CalendarDays,
  LifeBuoy, HardHat, Building2, Settings, ArrowLeftRight, LogOut, ChevronRight,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/components/AuthProvider';
import { SelectClientDialog } from '@/components/SelectClientDialog';

interface NavItem {
  label: string;
  icon: typeof LayoutGrid;
  path?: string;
  action?: 'more';
}

const internalItems: NavItem[] = [
  { label: 'Resumo', icon: Home, path: '/internal/dashboard' },
  { label: 'Projetos', icon: HardHat, path: '/internal/projects' },
  { label: 'Atualizações', icon: CalendarDays, path: '/internal/timeline' },
  { label: 'Equipe', icon: Users, path: '/internal/team' },
  { label: 'Mais', icon: MoreHorizontal, action: 'more' },
];

const clientItems: NavItem[] = [
  { label: 'Resumo', icon: Home, path: '/client/dashboard' },
  { label: 'Obras', icon: Building2, path: '/client/projects' },
  { label: 'Aprovações', icon: ShieldCheck, path: '/client/approvals' },
  { label: 'Chamados', icon: LifeBuoy, path: '/client/tickets' },
  { label: 'Mais', icon: MoreHorizontal, action: 'more' },
];

interface MobileBottomNavProps {
  portal: 'internal' | 'client';
}

export function MobileBottomNav({ portal }: MobileBottomNavProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const items = portal === 'internal' ? internalItems : clientItems;
  const [moreOpen, setMoreOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);

  const {
    signOut,
    portalRoles,
    activePortal,
    setActivePortal,
    linkedClientIds,
    setActiveClientId,
    internalAccessLevel
  } = useAuth();

  const canSwitch = internalAccessLevel === 'admin';
  const isInternal = portalRoles.includes('internal');
  const targetPortal = activePortal === 'internal' ? 'client' : 'internal';
  const switchLabel = targetPortal === 'client' ? 'Portal Cliente' : 'Portal Interno';

  const handleSwitch = () => {
    setMoreOpen(false);
    if (targetPortal === 'client') {
      if (!isInternal && linkedClientIds.length === 1) {
        flushSync(() => {
          setActiveClientId(linkedClientIds[0]);
          setActivePortal('client');
        });
        navigate('/client/projects');
        return;
      }
      setSwitchOpen(true);
      return;
    }
    flushSync(() => setActivePortal('internal'));
    navigate('/internal/dashboard');
  };

  const handleConfirmClient = (clientId: string) => {
    flushSync(() => {
      setActiveClientId(clientId);
      setActivePortal('client');
    });
    navigate('/client/projects');
  };

  const handleSignOut = async () => {
    setMoreOpen(false);
    await signOut();
    navigate('/login');
  };

  const profilePath = portal === 'internal' ? '/internal/profile' : '/client/profile';
  const settingsPath = portal === 'internal' ? '/internal/settings' : '/client/profile';

  return (
    <>
      <nav
        className={cn(
          'md:hidden fixed bottom-0 left-0 right-0 z-nav border-t backdrop-blur-xl',
          'bg-sidebar/92 border-sidebar-border/80',
        )}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-stretch justify-around h-[56px]">
          {items.map((item) => {
            const isActive = item.path
              ? location.pathname === item.path ||
                (item.path !== '/internal/dashboard' &&
                  item.path !== '/client/dashboard' &&
                  location.pathname.startsWith(item.path))
              : item.action === 'more' && moreOpen;

            const inner = (
              <>
                <div
                  className={cn(
                    'relative flex items-center justify-center w-7 h-7 rounded-[6px] transition-colors duration-150',
                    isActive && 'bg-primary/12',
                  )}
                >
                  <item.icon
                    className={cn(
                      'h-[17px] w-[17px] transition-colors',
                      isActive ? 'text-primary' : 'text-white/55',
                    )}
                    strokeWidth={isActive ? 2.25 : 1.75}
                  />
                </div>
                <span
                  className={cn(
                    'text-[10.5px] leading-none tracking-[-0.005em] transition-colors',
                    isActive ? 'text-primary font-semibold' : 'text-white/55 font-medium',
                  )}
                >
                  {item.label}
                </span>
              </>
            );

            const baseClass =
              'flex flex-col items-center justify-center flex-1 gap-1 min-w-0 px-1 transition-transform duration-150 active:scale-[0.94]';

            if (item.action === 'more') {
              return (
                <button
                  key="more"
                  type="button"
                  onClick={() => setMoreOpen(true)}
                  className={baseClass}
                  aria-label="Mais opções"
                >
                  {inner}
                </button>
              );
            }

            return (
              <Link key={item.path} to={item.path!} className={baseClass}>
                {inner}
              </Link>
            );
          })}
        </div>
      </nav>

      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent className="sm:max-w-[360px] p-0 overflow-hidden">
          <DialogHeader className="px-5 pt-5 pb-3">
            <DialogTitle className="text-[15px] font-semibold tracking-[-0.01em]">Mais opções</DialogTitle>
          </DialogHeader>
          <div className="px-2 pb-3">
            <MoreItem
              icon={User}
              label="Perfil"
              onClick={() => { setMoreOpen(false); navigate(profilePath); }}
            />
            <MoreItem
              icon={Settings}
              label="Configurações"
              onClick={() => { setMoreOpen(false); navigate(settingsPath); }}
            />
            {canSwitch && (
              <MoreItem
                icon={ArrowLeftRight}
                label={`Ir para ${switchLabel}`}
                onClick={handleSwitch}
              />
            )}
            <div className="my-2 mx-3 h-px bg-border/60" />
            <MoreItem
              icon={LogOut}
              label="Sair"
              onClick={handleSignOut}
              tone="destructive"
            />
          </div>
        </DialogContent>
      </Dialog>

      <SelectClientDialog
        open={switchOpen}
        onOpenChange={setSwitchOpen}
        allowedClientIds={isInternal ? undefined : linkedClientIds}
        onConfirm={handleConfirmClient}
      />
    </>
  );
}

function MoreItem({
  icon: Icon,
  label,
  onClick,
  tone = 'default',
}: {
  icon: typeof LayoutGrid;
  label: string;
  onClick: () => void;
  tone?: 'default' | 'destructive';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 h-11 px-3 rounded-[6px] text-[14px] font-medium transition-colors',
        tone === 'destructive'
          ? 'text-destructive hover:bg-destructive/10'
          : 'text-foreground hover:bg-muted/60 active:bg-muted',
      )}
    >
      <Icon
        className={cn('h-[18px] w-[18px] shrink-0', tone === 'destructive' ? 'text-destructive' : 'text-muted-foreground')}
        strokeWidth={1.75}
      />
      <span className="flex-1 text-left truncate">{label}</span>
      {tone !== 'destructive' && <ChevronRight className="h-4 w-4 text-muted-foreground/60 shrink-0" />}
    </button>
  );
}
