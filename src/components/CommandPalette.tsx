import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/stores/projectStore';
import { useClientStore } from '@/stores/clientStore';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  Building2,
  Calculator,
  CalendarDays,
  FileText,
  HardHat,
  LayoutGrid,
  LineChart,
  MessageCircle,
  Phone,
  LifeBuoy,
  Settings,
  Users,
  BarChart3,
  Plus,
  Upload,
  UserPlus,
  Zap,
  FileSpreadsheet,
  PackagePlus,
  Receipt,
} from 'lucide-react';

interface CommandPaletteProps {
  basePath: string;
}

const internalPages = [
  { title: 'Dashboard', url: '/internal/dashboard', icon: LayoutGrid, keywords: 'início home visão geral' },
  { title: 'Projetos', url: '/internal/projects', icon: HardHat, keywords: 'obras construção' },
  { title: 'Custos', url: '/internal/costs', icon: Calculator, keywords: 'financeiro gastos despesas' },
  { title: 'Equipe', url: '/internal/team', icon: Users, keywords: 'membros time colaboradores' },
  { title: 'Atualizações', url: '/internal/timeline', icon: LineChart, keywords: 'timeline histórico eventos' },
  { title: 'Empresas', url: '/internal/clients', icon: Building2, keywords: 'clientes parceiros' },
  { title: 'Chat', url: '/internal/chat', icon: MessageCircle, keywords: 'mensagens conversa' },
  { title: 'Análises', url: '/internal/analytics', icon: BarChart3, keywords: 'relatórios métricas kpi' },
  { title: 'Configurações', url: '/internal/settings', icon: Settings, keywords: 'preferências conta' },
];

const clientPages = [
  { title: 'Resumo', url: '/client/dashboard', icon: LayoutGrid, keywords: 'início home dashboard' },
  { title: 'Obras', url: '/client/projects', icon: HardHat, keywords: 'projetos construção' },
  { title: 'Atualizações', url: '/client/timeline', icon: CalendarDays, keywords: 'timeline histórico etapas eventos' },
  { title: 'Documentos', url: '/client/documents', icon: FileText, keywords: 'arquivos contratos' },
  { title: 'Aprovações', url: '/client/approvals', icon: Settings, keywords: 'pendentes decisão aprovar reprovar' },
  { title: 'Chamados', url: '/client/tickets', icon: LifeBuoy, keywords: 'suporte solicitação dúvida pedido' },
  { title: 'Equipe', url: '/client/team', icon: Users, keywords: 'membros responsáveis' },
];

const internalActions = [
  { title: 'Importar Proposta .XLSX', icon: FileSpreadsheet, action: 'import-xlsx', keywords: 'planilha excel proposta insumos cotação' },
  { title: 'Cadastrar Insumo (Almoxarifado)', icon: PackagePlus, action: 'new-material', keywords: 'estoque material insumo componente' },
  { title: 'Lançar Pagamento / Custo', icon: Receipt, action: 'new-cost', keywords: 'financeiro despesa pagar nota fiscal' },
  { title: 'Criar novo projeto', icon: Plus, action: 'new-project', keywords: 'adicionar obra' },
  { title: 'Cadastrar empresa', icon: UserPlus, action: 'new-client', keywords: 'adicionar cliente' },
  { title: 'Enviar documento', icon: Upload, action: 'upload-doc', keywords: 'arquivo upload' },
];

export function CommandPalette({ basePath }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { projects } = useProjectStore();
  const { clients } = useClientStore();

  const isInternal = basePath === '/internal';
  const pages = isInternal ? internalPages : clientPages;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const go = useCallback(
    (path: string) => {
      navigate(path);
      setOpen(false);
    },
    [navigate],
  );

  const handleAction = useCallback(
    (action: string) => {
      setOpen(false);
      switch (action) {
        case 'import-xlsx':
          navigate(`${basePath}/importar`);
          break;
        case 'new-material':
          navigate(`${basePath}/estoque`);
          setTimeout(() => document.dispatchEvent(new CustomEvent('cmd:new-material')), 200);
          break;
        case 'new-cost':
          navigate(`${basePath}/costs`);
          setTimeout(() => document.dispatchEvent(new CustomEvent('cmd:new-cost')), 200);
          break;
        case 'new-project':
          navigate(`${basePath}/projects`);
          setTimeout(() => document.dispatchEvent(new CustomEvent('cmd:new-project')), 200);
          break;
        case 'new-client':
          navigate(`${basePath}/clients`);
          setTimeout(() => document.dispatchEvent(new CustomEvent('cmd:new-client')), 200);
          break;
        case 'upload-doc':
          if (projects.length > 0) {
            navigate(`${basePath}/projects/${projects[0].id}`);
          }
          break;
      }
    },
    [navigate, basePath, projects],
  );

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Abrir busca global"
        title="Buscar (⌘K)"
        className="flex items-center gap-2 h-[34px] px-3 text-[13px] rounded-lg border transition-all duration-150 max-w-[240px] w-full bg-accent border-border text-muted-foreground hover:text-foreground hover:border-border focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background outline-none"
      >
        <span className="flex-1 text-left truncate">Buscar...</span>
        <kbd className="hidden md:inline-flex items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
          ⌘K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Buscar projetos, páginas, ações..." />
        <CommandList>
          <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>

          {/* Quick Actions (internal only) */}
          {isInternal && (
            <>
              <CommandGroup heading="Ações rápidas">
                {internalActions.map((item) => (
                  <CommandItem
                    key={item.action}
                    onSelect={() => handleAction(item.action)}
                    className="gap-2.5"
                    keywords={[item.keywords]}
                  >
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10">
                      <item.icon className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <span>{item.title}</span>
                    <Zap className="ml-auto h-3 w-3 text-muted-foreground/50" />
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
            </>
          )}

          {/* Pages */}
          <CommandGroup heading="Páginas">
            {pages.map((page) => (
              <CommandItem
                key={page.url}
                onSelect={() => go(page.url)}
                className="gap-2.5"
                keywords={[page.keywords]}
              >
                <page.icon className="h-4 w-4 text-muted-foreground" />
                <span>{page.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>

          {/* Projects */}
          {projects.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Projetos">
                {projects.map((project) => (
                  <CommandItem
                    key={project.id}
                    onSelect={() => go(`${basePath}/projects/${project.id}`)}
                    className="gap-2.5"
                    keywords={[project.clientId || '']}
                  >
                    <HardHat className="h-4 w-4 text-muted-foreground" />
                    <span>{project.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}

          {/* Clients (internal only) */}
          {isInternal && clients.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Empresas">
                {clients.map((client) => (
                  <CommandItem
                    key={client.id}
                    onSelect={() => go(`${basePath}/clients`)}
                    className="gap-2.5"
                    keywords={[client.email, client.cnpj || '']}
                  >
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <span>{client.company}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{client.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
