import { Outlet, Link, useLocation } from 'react-router-dom';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import { PageTransition } from '@/components/PageTransition';
import { NavLink } from '@/components/NavLink';
import { UserAvatar } from '@/components/UserAvatar';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { MobileHeader } from '@/components/MobileHeader';
import { NotificationDropdown } from '@/components/NotificationDropdown';
import { BuildIndicator } from '@/components/BuildIndicator';
import logoWhite from '@/assets/logo-klia-white.svg';
import ClientOnboarding from '@/components/ClientOnboarding';
import ClientTour from '@/components/ClientTour';
import { useAuth } from '@/components/AuthProvider';
import { useTheme } from 'next-themes';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import PortalSwitcher from '@/components/PortalSwitcher';
import { CommandPalette } from '@/components/CommandPalette';
import { useProjectStore } from '@/stores/projectStore';
import { usePendingApprovalsCount } from '@/hooks/usePendingApprovalsCount';
import { SelectClientGate } from '@/components/client/SelectClientGate';
import { SimulationBanner } from '@/components/client/SimulationBanner';
import { PresenceBeacon } from '@/components/PresenceBeacon';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useSidebar,
} from '@/components/ui/sidebar';
import { Check, CalendarDays, FileText, Settings, Home, LayoutGrid, LogOut, Users, ShieldCheck, LifeBuoy, ClipboardList, Monitor, Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AnimatePresence } from 'framer-motion';
import { PullToRefresh } from '@/components/PullToRefresh';

type BadgeKey = 'approvals';
type ClientNavItem = {
  title: string;
  url: string;
  icon: typeof Home;
  tourId: string;
  badgeKey?: BadgeKey;
};

const geralItems: ClientNavItem[] = [
  { title: 'Resumo', url: '/client/dashboard', icon: Home, tourId: 'nav-dashboard' },
];

const acompanharItems: ClientNavItem[] = [
  { title: 'Obras', url: '/client/projects', icon: LayoutGrid, tourId: 'nav-projects' },
  { title: 'Atualizações', url: '/client/timeline', icon: CalendarDays, tourId: 'nav-timeline' },
  { title: 'Resumo semanal', url: '/client/weekly-summary', icon: ClipboardList, tourId: 'nav-weekly-summary' },
  { title: 'Documentos', url: '/client/documents', icon: FileText, tourId: 'nav-documents' },
];

const decidirItems: ClientNavItem[] = [
  { title: 'Aprovações', url: '/client/approvals', icon: ShieldCheck, tourId: 'nav-approvals', badgeKey: 'approvals' },
];

const falarItems: ClientNavItem[] = [
  { title: 'Chamados', url: '/client/tickets', icon: LifeBuoy, tourId: 'nav-tickets' },
  { title: 'Equipe', url: '/client/team', icon: Users, tourId: 'nav-team' },
];

const navSections = [
  { label: 'Geral', items: geralItems },
  { label: 'Acompanhar', items: acompanharItems },
  { label: 'Decidir', items: decidirItems },
  { label: 'Falar com a KL', items: falarItems },
] as const;

const allClientItems = navSections.flatMap(section => section.items);

function getCurrentSectionTitle(pathname: string) {
  return allClientItems.find(item => pathname === item.url || pathname.startsWith(item.url + '/'))?.title ?? 'Resumo';
}

function MenuBadge({ count }: { count: number }) {
  if (count <= 0) return null;

  return (
    <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-[6px] border border-sidebar-primary/20 bg-sidebar-primary/10 px-1.5 font-mono-data text-[10px] font-semibold leading-none tabular-nums text-sidebar-primary">
      {count > 99 ? '99+' : count}
    </span>
  );
}

function SidebarNavItem({
  item,
  isActive,
  collapsed,
  badgeCount,
}: {
  item: ClientNavItem;
  isActive: boolean;
  collapsed: boolean;
  badgeCount?: number;
}) {
  return (
    <SidebarMenuItem className="mx-2" {...(item.tourId ? { 'data-tour': item.tourId } : {})}>
      <SidebarMenuButton asChild>
        <NavLink
          to={item.url}
          activeClassName=""
          className={cn(
            'relative flex items-center gap-2.5 overflow-hidden rounded-[6px] px-3 py-2 text-[12px] font-medium transition-colors duration-150',
            isActive
              ? 'bg-[rgba(255,255,255,0.08)] !text-white font-semibold'
              : 'text-sidebar-foreground/82 hover:!bg-[rgba(255,255,255,0.08)] hover:!text-white'
          )}
        >
          <span
            className={cn(
              'absolute left-0 top-1/2 h-[55%] w-[3px] -translate-y-1/2 rounded-r-sm bg-[#e8472a] transition-opacity duration-150',
              isActive ? 'opacity-100' : 'opacity-0'
            )}
          />
          <item.icon className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1 truncate">{item.title}</span>
              {badgeCount !== undefined && <MenuBadge count={badgeCount} />}
            </>
          )}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavSection({
  label,
  items,
  collapsed,
  isActive,
  badges,
}: {
  label: string;
  items: ClientNavItem[];
  collapsed: boolean;
  isActive: (url: string) => boolean;
  badges: Record<BadgeKey, { count: number }>;
}) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel className="px-5 pb-2 pt-5 font-mono-data text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/38">
        {label}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map(item => (
            <SidebarNavItem
              key={item.title}
              item={item}
              isActive={isActive(item.url)}
              collapsed={collapsed}
              badgeCount={item.badgeKey ? badges[item.badgeKey]?.count : undefined}
            />
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function SidebarActionLink({
  to,
  icon: Icon,
  children,
  collapsed,
}: {
  to: string;
  icon: typeof Settings;
  children: string;
  collapsed: boolean;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild>
        <NavLink
          to={to}
          activeClassName=""
          className="flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-[12px] font-medium text-sidebar-foreground/82 transition-colors duration-150 hover:!bg-[rgba(255,255,255,0.08)] hover:!text-white"
        >
          <Icon className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="truncate">{children}</span>}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function SidebarActionButton({
  onClick,
  icon: Icon,
  children,
  collapsed,
}: {
  onClick: () => void | Promise<void>;
  icon: typeof LogOut;
  children: string;
  collapsed: boolean;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild>
        <button
          onClick={onClick}
          className="flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[12px] font-medium text-sidebar-foreground/82 transition-colors duration-150 hover:!bg-[rgba(255,255,255,0.08)] hover:!text-white"
        >
          <Icon className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="truncate">{children}</span>}
        </button>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function ClientSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { signOut, profile } = useAuth();
  const location = useLocation();
  const { theme, setTheme } = useTheme();

  useProjectStore();
  const pendingApprovals = usePendingApprovalsCount();

  const badges: Record<BadgeKey, { count: number }> = {
    approvals: { count: pendingApprovals },
  };

  const isActive = (url: string) => location.pathname === url || location.pathname.startsWith(url + '/');

  return (
    <Sidebar collapsible="icon" className="hidden border-r border-sidebar-border md:flex">
      <div className="flex shrink-0 items-center px-[18px] py-6 pb-5">
        <img src={logoWhite} alt="KLIA Hub" className={collapsed ? 'h-5' : 'h-6'} />
      </div>

      <div className="mx-3 border-b border-sidebar-border" />

      <SidebarContent className="pt-3">
        {navSections.map(section => (
          <NavSection
            key={section.label}
            label={section.label}
            items={[...section.items]}
            collapsed={collapsed}
            isActive={isActive}
            badges={badges}
          />
        ))}
      </SidebarContent>

      <div className="mt-auto border-t border-sidebar-border px-3 pb-3 pt-3">
        <Link
          to="/client/profile"
          className={cn(
            'flex items-center gap-3 rounded-[6px] px-3 py-2 transition-colors hover:bg-[rgba(255,255,255,0.06)]',
            collapsed && 'justify-center px-2'
          )}
        >
          <UserAvatar
            avatarUrl={profile?.avatar_url}
            name={profile?.full_name}
            className="h-9 w-9 rounded-[6px]"
            initialsClassName="text-[11px]"
          />
          {!collapsed && (
            <div className="min-w-0 text-left">
              <p className="truncate text-[12px] font-semibold leading-tight text-sidebar-accent-foreground">
                {profile?.full_name || 'Usuário'}
              </p>
              <p className="mt-0.5 truncate font-mono-data text-[10px] leading-tight text-sidebar-foreground/50">
                {profile?.title || ''}
              </p>
            </div>
          )}
        </Link>

        <div className="mt-2 border-t border-sidebar-border pt-2">
          <SidebarMenu>
            <PortalSwitcher collapsed={collapsed} />
            <SidebarActionLink to="/client/settings" icon={Settings} collapsed={collapsed}>
              Configurações
            </SidebarActionLink>

            {/* Appearance Theme Selector */}
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton 
                    className="flex w-full items-center justify-between gap-2.5 rounded-[6px] px-3 py-2 text-[12px] font-medium text-sidebar-foreground/82 transition-colors duration-150 hover:!bg-[rgba(255,255,255,0.08)] hover:!text-white outline-none"
                  >
                    <div className="flex items-center gap-2.5">
                      <Monitor className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">Aparência</span>}
                    </div>
                    {!collapsed && (
                      <div className="flex items-center">
                        {theme === 'light' ? <Sun className="h-3.5 w-3.5 opacity-60" /> : theme === 'dark' ? <Moon className="h-3.5 w-3.5 opacity-60" /> : <Monitor className="h-3.5 w-3.5 opacity-60" />}
                      </div>
                    )}
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="right" align="end" sideOffset={16} className="w-36 z-dropdown bg-popover/95 backdrop-blur-xl border border-border shadow-2xl p-1 rounded-xl">
                  <DropdownMenuItem onClick={() => setTheme("light")} className={`cursor-pointer flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12px] font-medium outline-none transition-colors ${theme === 'light' ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'}`}>
                    <div className="flex items-center gap-2.5">
                      <Sun className="h-3.5 w-3.5" />
                      <span>Claro</span>
                    </div>
                    {theme === 'light' && <Check className="h-3 w-3" />}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTheme("dark")} className={`cursor-pointer flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12px] font-medium outline-none transition-colors mt-0.5 ${theme === 'dark' ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'}`}>
                    <div className="flex items-center gap-2.5">
                      <Moon className="h-3.5 w-3.5" />
                      <span>Escuro</span>
                    </div>
                    {theme === 'dark' && <Check className="h-3 w-3" />}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTheme("system")} className={`cursor-pointer flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12px] font-medium outline-none transition-colors mt-0.5 ${theme === 'system' ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'}`}>
                    <div className="flex items-center gap-2.5">
                      <Monitor className="h-3.5 w-3.5" />
                      <span>Sistema</span>
                    </div>
                    {theme === 'system' && <Check className="h-3 w-3" />}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
            <SidebarActionButton
              collapsed={collapsed}
              icon={LogOut}
              onClick={async () => {
                await signOut();
                window.location.href = '/login';
              }}
            >
              Sair
            </SidebarActionButton>
          </SidebarMenu>
        </div>
      </div>
    </Sidebar>
  );
}

export default function ClientLayout() {
  const { profile, activePortal, activeClientId } = useAuth();
  const location = useLocation();
  const currentSectionTitle = getCurrentSectionTitle(location.pathname);

  // Blindagem: /client/* nunca carrega sem activeClientId.
  // Cliente real com 1 vínculo já tem isso setado no login.
  // Internal que entrou na URL /client/* direto cai aqui e precisa escolher.
  if (activePortal === 'client' && !activeClientId) {
    return <SelectClientGate />;
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-background">
        <PresenceBeacon />
        <ClientSidebar />

        <div className="flex min-w-0 max-w-full flex-1 flex-col overflow-hidden">
          <SimulationBanner />
          <MobileHeader variant="dark">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <img src={logoWhite} alt="KLIA Hub" className="h-[18px] w-auto shrink-0" />
                <span
                  className="truncate font-mono-data text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55"
                >
                  {currentSectionTitle}
                </span>
              </div>
              <div className="flex items-center gap-2 [&_button]:text-white/85 [&_svg]:text-white/85">
                <NotificationDropdown basePath="/client" />
              </div>
            </div>
          </MobileHeader>

          <header
            className="hidden h-[52px] shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-7 md:flex"
            style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}
          >
            <BuildIndicator />
            <div className="flex-1" />

            <div className="flex items-center gap-4">
              <div className="max-w-[200px] w-full hidden sm:block">
                <CommandPalette basePath="/client" />
              </div>
              <div className="flex items-center gap-3">
                <div data-tour="header-notifications">
                  <NotificationDropdown basePath="/client" />
                </div>
                <Link to="/client/profile" data-tour="header-profile">
                  <UserAvatar
                    avatarUrl={profile?.avatar_url}
                    name={profile?.full_name}
                    className="h-9 w-9 cursor-pointer rounded-full"
                    initialsClassName="text-[11px]"
                  />
                </Link>
              </div>
            </div>
          </header>

          <main className="min-w-0 max-w-full flex-1 flex flex-col min-h-0 overflow-y-auto overflow-x-hidden pb-[calc(60px+env(safe-area-inset-bottom)+1.5rem)] md:pb-0">
            <PullToRefresh onRefresh={async () => window.location.reload()}>
              <RouteErrorBoundary resetKey={location.pathname}>
                <AnimatePresence mode="wait">
                  <PageTransition key={location.pathname}>
                    <Outlet />
                  </PageTransition>
                </AnimatePresence>
              </RouteErrorBoundary>
            </PullToRefresh>
          </main>
        </div>
      </div>

      <MobileBottomNav portal="client" />
      <ClientOnboarding />
      <ClientTour />
    </SidebarProvider>
  );
}
