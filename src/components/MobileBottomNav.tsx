import { useLocation, Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Home, LayoutGrid, MoreHorizontal, ShieldCheck, User, Users, CalendarDays, LifeBuoy, HardHat, Building2, Gauge } from 'lucide-react';

interface NavItem {
  label: string;
  icon: typeof LayoutGrid;
  path: string;
}

const internalItems: NavItem[] = [
  { label: 'Dashboard', icon: Gauge, path: '/internal/dashboard' },
  { label: 'Projetos', icon: HardHat, path: '/internal/projects' },
  { label: 'Atualizações', icon: CalendarDays, path: '/internal/timeline' },
  { label: 'Equipe', icon: Users, path: '/internal/team' },
  { label: 'Perfil', icon: User, path: '/internal/profile' },
];

const clientItems: NavItem[] = [
  { label: 'Resumo', icon: Home, path: '/client/dashboard' },
  { label: 'Obras', icon: Building2, path: '/client/projects' },
  { label: 'Aprovações', icon: ShieldCheck, path: '/client/approvals' },
  { label: 'Chamados', icon: LifeBuoy, path: '/client/tickets' },
  { label: 'Mais', icon: MoreHorizontal, path: '/client/profile' },
];

interface MobileBottomNavProps {
  portal: 'internal' | 'client';
}

export function MobileBottomNav({ portal }: MobileBottomNavProps) {
  const location = useLocation();
  const items = portal === 'internal' ? internalItems : clientItems;

  return (
    <nav
      className={cn(
        'md:hidden fixed bottom-0 left-0 right-0 z-nav backdrop-blur-lg border-t',
        portal === 'client'
          ? 'bg-sidebar/95 border-sidebar-border'
          : 'bg-card/95 border-border'
      )}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-stretch justify-around h-[60px]">
        {items.map((item) => {
          const isActive = location.pathname === item.path ||
            (item.path !== '/internal/dashboard' && location.pathname.startsWith(item.path));

          const isDark = portal === 'client';
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex flex-col items-center justify-center flex-1 gap-1 min-w-0 px-1 transition-all duration-150 active:scale-90',
                isActive
                  ? isDark ? 'text-white' : 'text-primary'
                  : isDark ? 'text-white/55' : 'text-muted-foreground'
              )}
            >
              <div className={cn(
                'relative flex items-center justify-center w-8 h-8 rounded-[6px] transition-all duration-200',
                isActive && (isDark ? 'bg-white/10' : 'bg-primary/10')
              )}>
                <item.icon className={cn('h-[18px] w-[18px]', isActive && 'stroke-[2.5]')} />
              </div>
              <span className={cn(
                'text-[10px] leading-none',
                isActive ? 'font-semibold' : 'font-medium'
              )}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
