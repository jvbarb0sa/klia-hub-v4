import { Outlet, useLocation, Link, useNavigate } from 'react-router-dom';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { PageTransition } from '@/components/PageTransition';
import InternalOnboarding from '@/components/InternalOnboarding';
import { useAuth } from '@/components/AuthProvider';
import { NavLink } from '@/components/NavLink';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CommandPalette } from '@/components/CommandPalette';
import { UserAvatar } from '@/components/UserAvatar';
import { NotificationDropdown } from '@/components/NotificationDropdown';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { MobileHeader } from '@/components/MobileHeader';
import { BuildIndicator } from '@/components/BuildIndicator';
import logoWhite from '@/assets/logo-klia-white.svg';
import PortalSwitcher from '@/components/PortalSwitcher';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, useSidebar,
} from '@/components/ui/sidebar';
import { useChatUnreadCount } from '@/hooks/useChatUnreadCount';
import { useProjectStore } from '@/stores/projectStore';
import { Building2, BarChart3, LineChart, MessageCircle, Settings, LayoutGrid, LogOut, UserCog, Users, Calculator, HardHat, CalendarDays, Megaphone, Lock, FileText, BookOpen, PackageSearch, ShoppingCart, Boxes, FileInput, ChevronDown, Monitor, Sun, Moon, Check, Rocket, Terminal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { canAccessSocialHub, normalizeEmail } from '@/lib/socialHubAccess';
import { AnimatePresence } from 'framer-motion';
import { ChangelogModal } from '@/components/changelog/ChangelogModal';
import { useChangelogStore } from '@/stores/changelogStore';
import { useSystemFlags } from '@/hooks/useSystemFlags';
import { useCheatCode, OMNI_ROUTE } from '@/lib/omni/ghostDoor';
import { PresenceBeacon } from '@/components/PresenceBeacon';

const principalItems = [
  { title: 'Dashboard', url: '/internal/dashboard', icon: LayoutGrid },
];

const operacaoItems = [
  { title: 'Projetos', url: '/internal/projects', icon: HardHat, badgeKey: 'projects' as const },
  { title: 'Agenda', url: '/internal/agenda', icon: CalendarDays, flagKey: 'module.agenda' },
  { title: 'Atualizações', url: '/internal/timeline', icon: LineChart },
  { title: 'Custos', url: '/internal/costs', icon: Calculator },
];

const suprimentosItems = [
  { title: 'Materiais', url: '/internal/materials', icon: PackageSearch, flagKey: 'module.materials' },
  { title: 'Compras', url: '/internal/purchases', icon: ShoppingCart, flagKey: 'module.purchases' },
  { title: 'Estoque', url: '/internal/estoque', icon: Boxes, flagKey: 'module.estoque' },
  { title: 'Importar proposta', url: '/internal/importar', icon: FileInput, flagKey: 'module.importar' },
];

const comunicacaoItems = [
  { title: 'Chat', url: '/internal/chat', icon: MessageCircle, badgeKey: 'chat' as const, flagKey: 'module.chat' },
  { title: 'Equipe', url: '/internal/team', icon: Users },
  { title: 'Social Hub', url: '/internal/social-hub', icon: Megaphone, comingSoon: true },
];

const ferramentasItems = [
  { title: 'Criador de propostas', url: '/internal/proposals', icon: FileText, comingSoon: true },
  { title: 'Leitor de projetos', url: '/internal/project-reader', icon: BookOpen, comingSoon: true },
];

const inteligenciaItems = [
  { title: 'Análises', url: '/internal/analytics', icon: BarChart3, flagKey: 'module.analytics' },
  { title: 'Diário de Produção', url: '/internal/dev-log', icon: Terminal, flagKey: 'module.dev_log' },
];

const administracaoItems = [
  { title: 'Empresas', url: '/internal/clients', icon: Building2 },
  { title: 'Usuários', url: '/internal/users', icon: UserCog },
];

const socialHubNewTagExpiresAt = new Date('2026-05-13T23:59:59-03:00').getTime();

function shouldShowSocialHubNewTag() {
  return Date.now() <= socialHubNewTagExpiresAt;
}

type NavItem = { title: string; url: string; icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>; badgeKey?: 'projects' | 'chat'; comingSoon?: boolean; flagKey?: string };

function MenuBadge({ count }: { count: number; accent?: boolean }) {
  if (!count) return null;
  return (
    <span
      className="ml-auto flex items-center justify-center text-[10px] font-semibold leading-none tabular-nums"
      style={{
        height: 20, minWidth: 24, borderRadius: 10, padding: '0 6px',
        backgroundColor: 'rgba(232,71,42,0.85)',
        color: '#fff',
        border: '1px solid rgba(232,71,42,0.4)',
      }}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

function SidebarNavItem({ item, collapsed, badgeCount, badgeAccent }: { item: NavItem; collapsed: boolean; badgeCount?: number; badgeAccent?: boolean }) {
  const location = useLocation();
  const { user } = useAuth();
  const isActive = location.pathname === item.url || location.pathname.startsWith(item.url + '/');
  const isSocialHub = item.title === 'Social Hub';
  const normalizedEmail = normalizeEmail(user?.email);
  const socialHubRestricted = isSocialHub && !canAccessSocialHub(normalizedEmail);
  const showSocialHubNewTag = isSocialHub && !socialHubRestricted && shouldShowSocialHubNewTag();

  const navContent = (
    <SidebarMenuItem className="mx-2">
      <SidebarMenuButton asChild>
        <NavLink
          to={item.url}
          className="relative flex items-center gap-[10px] px-3 py-[7px] rounded-md text-[13px] font-medium hover:!bg-[rgba(255,255,255,0.08)] hover:!text-white overflow-hidden"
          activeClassName=""
          style={{
            color: isActive ? '#ffffff' : 'rgba(255,255,255,0.82)',
            background: isActive ? 'rgba(255,255,255,0.08)' : 'transparent',
            fontWeight: isActive ? 600 : 500,
            transition: 'all 180ms ease',
          }}
        >
          {isActive && (
            <span
              className="absolute left-0 top-1/2 -translate-y-1/2 rounded-r-sm"
              style={{
                width: '3px',
                height: '55%',
                backgroundColor: '#e8472a',
              }}
            />
          )}
          <item.icon className="h-[18px] w-[18px] shrink-0" style={{ opacity: isActive ? 1 : 0.85, transition: 'opacity 180ms ease' }} />
          {!collapsed && <span className="flex-1 truncate">{item.title}</span>}
          {!collapsed && socialHubRestricted && (
            <Lock className="h-3 w-3 shrink-0" style={{ color: 'rgba(255,255,255,0.45)' }} aria-label="Acesso restrito" />
          )}
          {!collapsed && showSocialHubNewTag && (
            <span className="rounded-[6px] border border-primary/70 bg-primary/25 px-1.5 py-0.5 text-[9px] font-bold uppercase leading-none text-primary">
              new
            </span>
          )}
          {!collapsed && item.comingSoon && (
            <span className="rounded-[6px] border border-white/20 bg-white/5 px-1.5 py-0.5 text-[8px] font-bold uppercase leading-none text-white/40">
              em breve
            </span>
          )}
          {!collapsed && badgeCount !== undefined && <MenuBadge count={badgeCount} accent={badgeAccent} />}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  if (socialHubRestricted) {
    return (
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>{navContent}</TooltipTrigger>
          <TooltipContent side="right" className="text-xs max-w-[220px]">
            Acesso restrito. Disponível apenas para usuários autorizados.
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  if (collapsed) {
    return (
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>{navContent}</TooltipTrigger>
          <TooltipContent side="right" className="text-xs">
            {item.title}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return navContent;
}

function NavSection({ label, items, collapsed, badgeCounts, defaultOpen = true }: { label: string; items: NavItem[]; collapsed: boolean; badgeCounts: Record<string, { count: number; accent?: boolean }>; defaultOpen?: boolean }) {
  const location = useLocation();
  const isActive = items.some(item => location.pathname === item.url || location.pathname.startsWith(item.url + '/'));
  const [isOpen, setIsOpen] = useState(defaultOpen || isActive);

  useEffect(() => {
    if (isActive) setIsOpen(true);
  }, [isActive]);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="group/collapsible">
      <SidebarGroup className="py-2">
        <CollapsibleTrigger asChild>
          <SidebarGroupLabel 
            className={`text-[10px] font-bold uppercase tracking-[0.14em] px-3 py-4 flex items-center justify-between cursor-pointer rounded-lg transition-all duration-200 select-none ${isOpen ? 'text-white/60 mb-2' : 'text-white/40 hover:text-white/90 hover:bg-white/[0.04]'}`}
          >
            <span>{label}</span>
            <div className={`flex items-center justify-center h-6 w-6 rounded-md transition-colors duration-200 ${isOpen ? 'text-white/90' : 'text-white/40 group-hover/collapsible:text-white/90'}`}>
              <ChevronDown className="h-4 w-4 transition-transform duration-300 ease-in-out group-data-[state=open]/collapsible:rotate-180" />
            </div>
          </SidebarGroupLabel>
        </CollapsibleTrigger>
        <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {items.map((item) => (
                <SidebarNavItem
                  key={item.title}
                  item={item}
                  collapsed={collapsed}
                  badgeCount={item.badgeKey ? badgeCounts[item.badgeKey]?.count : undefined}
                  badgeAccent={item.badgeKey ? badgeCounts[item.badgeKey]?.accent : undefined}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  );
}

function ScrollableNav({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [topFade, setTopFade] = useState(false);
  const [bottomFade, setBottomFade] = useState(false);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    // The actual scroller is the SidebarContent child
    const scroller = root.querySelector<HTMLElement>('[data-sidebar="content"]') ?? root.firstElementChild as HTMLElement | null;
    if (!scroller) return;

    const update = () => {
      const { scrollTop, scrollHeight, clientHeight } = scroller;
      setTopFade(scrollTop > 4);
      setBottomFade(scrollTop + clientHeight < scrollHeight - 4);
    };
    update();
    scroller.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(scroller);
    return () => {
      scroller.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className="relative flex-1 min-h-0 flex flex-col">
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 right-0 top-0 h-6 transition-opacity duration-200"
        style={{
          opacity: topFade ? 1 : 0,
          background: 'linear-gradient(to bottom, hsl(var(--sidebar-background)) 0%, hsl(var(--sidebar-background) / 0) 100%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 right-0 bottom-0 h-10 sm:h-8 transition-opacity duration-200"
        style={{
          opacity: bottomFade ? 1 : 0,
          background: 'linear-gradient(to top, hsl(var(--sidebar-background)) 0%, hsl(var(--sidebar-background) / 0) 100%)',
        }}
      />
    </div>
  );
}

function InternalSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { signOut, profile } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const chatUnread = useChatUnreadCount();
  const { projects } = useProjectStore();
  const { isEnabled } = useSystemFlags();

  const badgeCounts: Record<string, { count: number; accent?: boolean }> = {
    projects: { count: projects.length },
    chat: { count: chatUnread, accent: true },
  };

  /** Kill switch desligado no O.M.N.I. → o módulo some do menu em ~1s, sem deploy. */
  const live = (items: NavItem[]) => items.filter((i) => !i.flagKey || isEnabled(i.flagKey));

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border hidden md:flex">
      {/* Logo (fixo) */}
      <div className="flex items-center px-[18px] py-6 pb-5 shrink-0">
        <img src={logoWhite} alt="KLIA Hub" className={collapsed ? "h-5" : "h-6"} />
      </div>
      <div className="mx-3 border-b shrink-0" style={{ borderColor: 'rgba(255,255,255,0.08)' }} />

      <ScrollableNav>
        <SidebarContent className="pt-1 kl-sidebar-scroll">
          <NavSection label="Principal" items={principalItems} collapsed={collapsed} badgeCounts={badgeCounts} defaultOpen={true} />
          <NavSection label="Operação" items={live(operacaoItems)} collapsed={collapsed} badgeCounts={badgeCounts} defaultOpen={true} />
          <NavSection label="Suprimentos" items={live(suprimentosItems)} collapsed={collapsed} badgeCounts={badgeCounts} defaultOpen={true} />
          <NavSection label="Comunicação" items={live(comunicacaoItems)} collapsed={collapsed} badgeCounts={badgeCounts} defaultOpen={true} />
          <NavSection label="Ferramentas" items={live(ferramentasItems)} collapsed={collapsed} badgeCounts={badgeCounts} defaultOpen={false} />
          <NavSection label="Inteligência" items={live(inteligenciaItems)} collapsed={collapsed} badgeCounts={badgeCounts} defaultOpen={false} />
          <NavSection label="Administração" items={live(administracaoItems)} collapsed={collapsed} badgeCounts={badgeCounts} defaultOpen={false} />
        </SidebarContent>
      </ScrollableNav>

      {/* Footer / área de conta (fixo) */}
      <div className="shrink-0 px-3 pb-3 pt-3 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <div
          className="rounded-[8px] overflow-hidden"
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          {/* Profile */}
          <Link
            to="/internal/profile"
            className={`flex items-center gap-3 px-2.5 py-2.5 transition-colors hover:bg-[rgba(255,255,255,0.04)] ${collapsed ? 'justify-center px-2' : ''}`}
          >
            <UserAvatar avatarUrl={profile?.avatar_url} name={profile?.full_name} className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-md" initialsClassName="text-[11px]" />
            {!collapsed && (
              <div className="min-w-0 text-left flex-1">
                <p className="text-[12.5px] font-semibold text-white truncate leading-tight">{profile?.full_name || 'Usuário'}</p>
                <p className="text-[10.5px] truncate leading-tight mt-0.5" style={{ color: 'rgba(255,255,255,0.45)' }}>{profile?.title || 'Conta'}</p>
              </div>
            )}
          </Link>

          <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }} />

          {/* Account actions */}
          <div className="px-2 py-2">
            <SidebarMenu className="gap-1.5">
              <PortalSwitcher collapsed={collapsed} />
              <SidebarMenuItem className="mx-0">
              <SidebarMenuButton asChild>
                <NavLink
                  to="/internal/settings"
                  className="flex items-center gap-3 px-3 py-2 rounded-md text-[12.5px] font-medium transition-colors duration-150 hover:!bg-[rgba(255,255,255,0.06)] hover:!text-white"
                  activeClassName=""
                  style={{ color: 'rgba(255,255,255,0.6)' }}
                >
                  <Settings className="h-4 w-4" style={{ opacity: 0.8 }} />
                  {!collapsed && <span>Configurações</span>}
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            {/* Appearance Theme Selector */}
            <SidebarMenuItem className="mx-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton 
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-[12.5px] font-medium transition-colors duration-150 hover:!bg-[rgba(255,255,255,0.06)] hover:!text-white outline-none"
                    style={{ color: 'rgba(255,255,255,0.6)' }}
                  >
                    <div className="flex items-center gap-3">
                      <Monitor className="h-4 w-4" style={{ opacity: 0.8 }} />
                      {!collapsed && <span>Aparência</span>}
                    </div>
                    {!collapsed && (
                      <div className="flex items-center">
                        {theme === 'light' ? <Sun className="h-3.5 w-3.5 opacity-60" /> : theme === 'dark' ? <Moon className="h-3.5 w-3.5 opacity-60" /> : <Monitor className="h-3.5 w-3.5 opacity-60" />}
                      </div>
                    )}
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="right" align="end" sideOffset={16} className="w-36 z-dropdown bg-[#0A0A0A]/95 backdrop-blur-xl border border-white/10 shadow-2xl p-1 rounded-xl">
                  <DropdownMenuItem onClick={() => setTheme("light")} className={`cursor-pointer flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12px] font-medium outline-none transition-colors ${theme === 'light' ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}>
                    <div className="flex items-center gap-2.5">
                      <Sun className="h-3.5 w-3.5" />
                      <span>Claro</span>
                    </div>
                    {theme === 'light' && <Check className="h-3 w-3" />}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTheme("dark")} className={`cursor-pointer flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12px] font-medium outline-none transition-colors mt-0.5 ${theme === 'dark' ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}>
                    <div className="flex items-center gap-2.5">
                      <Moon className="h-3.5 w-3.5" />
                      <span>Escuro</span>
                    </div>
                    {theme === 'dark' && <Check className="h-3 w-3" />}
                  </DropdownMenuItem>
                  <div className="h-[1px] bg-white/10 my-1 mx-1" />
                  <DropdownMenuItem onClick={() => setTheme("system")} className={`cursor-pointer flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12px] font-medium outline-none transition-colors ${theme === 'system' ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}>
                    <div className="flex items-center gap-2.5">
                      <Monitor className="h-3.5 w-3.5" />
                      <span>Sistema</span>
                    </div>
                    {theme === 'system' && <Check className="h-3 w-3" />}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>

            <SidebarMenuItem className="mx-0">
              <SidebarMenuButton asChild>
                <button
                  onClick={async () => {
                    await signOut();
                    window.location.href = '/login';
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-[12.5px] font-medium transition-colors duration-150 hover:!bg-[rgba(255,255,255,0.06)] hover:!text-white"
                  style={{ color: 'rgba(255,255,255,0.6)' }}
                >
                  <LogOut className="h-4 w-4" style={{ opacity: 0.8 }} />
                  {!collapsed && <span>Sair</span>}
                </button>
              </SidebarMenuButton>
            </SidebarMenuItem>
            </SidebarMenu>
          </div>
        </div>
        {!collapsed && (
          <div className="text-[10px] text-left pt-2 px-1 tracking-wide" style={{ color: 'rgba(255,255,255,0.3)' }}>
            Desenvolvido por <a href="https://www.instagram.com/fcs_studio/" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors font-medium">FCS-STUDIO</a>
          </div>
        )}
      </div>
    </Sidebar>
  );
}

function InternalMobileHeader() {
  const { open, hasUnread } = useChangelogStore();

  return (
    <MobileHeader variant="dark">
      <div className="flex items-center justify-between px-4 py-3">
        <img src={logoWhite} alt="KLIA Hub" className="h-5 w-auto" />
        <div className="flex items-center gap-2">
          <Button onClick={open} variant="ghost" size="icon" className="relative w-8 h-8 rounded-full text-white/70 hover:bg-white/10 hover:text-white transition-colors" aria-label={hasUnread ? 'Novidades não lidas' : 'Novidades'}>
            <Rocket className="w-4 h-4" />
            {hasUnread && (
              <span aria-hidden className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-primary ring-2 ring-[#020202]" />
            )}
          </Button>
          <CommandPalette basePath="/internal" />
          <NotificationDropdown basePath="/internal" />
        </div>
      </div>
    </MobileHeader>
  );
}

function InternalDesktopHeader() {
  const { profile } = useAuth();
  const { open, hasUnread } = useChangelogStore();

  return (
    <header className="hidden md:flex h-[52px] border-b border-border bg-card shrink-0 items-center justify-between px-7 gap-4">
      <div className="flex items-center gap-4 flex-1">
        <BuildIndicator interactive />
        <div className="h-4 w-px bg-border/60" />
        <Breadcrumbs />
      </div>
      <div className="flex items-center gap-3">
        <Button onClick={open} variant="ghost" size="icon" className="relative w-9 h-9 rounded-full text-muted-foreground hover:bg-accent hover:text-foreground transition-colors" aria-label={hasUnread ? 'Novidades não lidas' : 'Novidades'} title={hasUnread ? 'Novidades não lidas' : 'Novidades'}>
          <Rocket className="w-4 h-4" />
          {hasUnread && (
            <span aria-hidden className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary ring-2 ring-card" />
          )}
        </Button>
        <CommandPalette basePath="/internal" />
        <NotificationDropdown basePath="/internal" />
        <Link to="/internal/profile">
          <UserAvatar
            avatarUrl={profile?.avatar_url}
            name={profile?.full_name}
            className="h-9 w-9 rounded-full cursor-pointer"
            initialsClassName="text-[11px]"
          />
        </Link>
      </div>
    </header>
  );
}

export default function InternalLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { internalAccessLevel } = useAuth();
  const isChat = location.pathname.startsWith('/internal/chat');

  // Ghost Door: digitar K-L-I-A-G-O-D em qualquer tela interna abre o O.M.N.I.
  // Só escutamos para admin — não por segurança (a RLS é que protege), mas para
  // que a sequência não faça absolutamente nada no teclado de mais ninguém.
  useCheatCode(() => navigate(OMNI_ROUTE), internalAccessLevel === 'admin');

  return (
    <SidebarProvider>
      <TooltipProvider delayDuration={0}>
        <div className="h-full flex w-full overflow-hidden">
        <PresenceBeacon />
        <InternalSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <InternalMobileHeader />
          <InternalDesktopHeader />
          {isChat ? (
            <main className="flex-1 min-h-0 overflow-hidden">
              <RouteErrorBoundary resetKey={location.pathname}>
                <Outlet />
              </RouteErrorBoundary>
            </main>
          ) : (
            <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative pb-20 md:pb-0">
              <RouteErrorBoundary resetKey={location.pathname}>
                <AnimatePresence mode="wait">
                  <PageTransition key={location.pathname}>
                    <Outlet />
                  </PageTransition>
                </AnimatePresence>
              </RouteErrorBoundary>
            </main>
          )}
        </div>
      </div>
      <MobileBottomNav portal="internal" />
      <InternalOnboarding />
      <ChangelogModal />
      </TooltipProvider>
    </SidebarProvider>
  );
}
