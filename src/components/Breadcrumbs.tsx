import { useLocation, Link } from 'react-router-dom';
import { useProjectStore } from '@/stores/projectStore';
import { useClientStore } from '@/stores/clientStore';
import {
  Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

const routeLabels: Record<string, string> = {
  dashboard: 'Dashboard',
  projects: 'Projetos',
  costs: 'Custos',
  team: 'Equipe',
  timeline: 'Atualizações',
  users: 'Usuários',
  clients: 'Empresas',
  settings: 'Configurações',
  profile: 'Perfil',
  documents: 'Documentos',
  calls: 'Chamadas',
};

export function Breadcrumbs() {
  const location = useLocation();
  const { projects } = useProjectStore();
  const { clients } = useClientStore();

  const segments = location.pathname.split('/').filter(Boolean);
  // segments: ['internal', 'projects', ':id'] or ['client', 'projects', ':id']

  if (segments.length < 2) return null;

  const portal = segments[0]; // 'internal' or 'client'
  const crumbs: { label: string; path?: string }[] = [];

  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i];
    const label = routeLabels[seg];

    if (label) {
      const path = `/${segments.slice(0, i + 1).join('/')}`;
      crumbs.push({ label, path });
    } else {
      // Dynamic segment, try to resolve name
      const prev = segments[i - 1];
      if (prev === 'projects') {
        const project = projects.find(p => p.id === seg);
        crumbs.push({ label: project?.name || seg });
      } else if (prev === 'clients') {
        const client = clients.find(c => c.id === seg);
        crumbs.push({ label: client?.company || seg });
      } else {
        crumbs.push({ label: seg });
      }
    }
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((crumb, i) => {
          const isLast = i === crumbs.length - 1;
          return (
            <BreadcrumbItem key={i}>
              {i > 0 && <BreadcrumbSeparator />}
              {isLast ? (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink asChild>
                  <Link to={crumb.path!}>{crumb.label}</Link>
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
