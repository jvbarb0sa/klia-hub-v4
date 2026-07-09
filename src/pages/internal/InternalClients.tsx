import { useState, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useClientStore } from '@/stores/clientStore';
import { useProjectStore } from '@/stores/projectStore';
import { useUpdateClient, useDeleteClient } from '@/hooks/mutations';
import { CreateClientDialog } from '@/components/CreateClientDialog';
import { InviteUserWizard, type InviteFormData } from '@/components/InviteUserWizard';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { MoreHorizontal, Mail, Search, Pencil, Plus, Trash2, ArrowUpDown, ArrowUp, ArrowDown, Upload, X, Loader2, MessageSquare, CalendarPlus, CheckCircle2, FileText, UserPlus } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { CguPanel } from '@/components/CguPanel';
import { ClientAvatar } from '@/components/clients/ClientAvatar';
import { ClientSpotlightDrawer } from '@/components/clients/ClientSpotlightDrawer';
import { useClientHealthSignals } from '@/hooks/useClientHealthSignals';
import { useClientFinancialSignals } from '@/hooks/useClientFinancialSignals';
import { useClientRelationshipSignals } from '@/hooks/useClientRelationshipSignals';
import { calculateClientHealth, type ClientHealth } from '@/lib/clientHealth';
import { calculateClientRevenueMetrics } from '@/lib/clientRevenue';
import { calculateClientRelationshipPulse, type ClientRelationshipPulse } from '@/lib/clientRelationship';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

type SortKey = 'company' | 'name' | 'projects' | 'health' | 'relationship';
type SortDir = 'asc' | 'desc';
type StatusFilter = 'all' | 'attention' | 'stale' | 'risk' | 'no_project';

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

export default function InternalClients() {
  const { clients } = useClientStore();
  const { projects } = useProjectStore();
  const { toast } = useToast();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const updateClientMutation = useUpdateClient();
  const deleteClientMutation = useDeleteClient();
  const { data: healthSignals } = useClientHealthSignals();
  const projectIds = useMemo(() => projects.map((project) => project.id), [projects]);
  const { data: financialSignals } = useClientFinancialSignals(projectIds);
  const { data: relationshipSignals } = useClientRelationshipSignals(projectIds);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [editName, setEditName] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editCnpj, setEditCnpj] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editLogoUrl, setEditLogoUrl] = useState<string | null>(null);
  const [editLogoFile, setEditLogoFile] = useState<File | null>(null);
  const [editLogoPreview, setEditLogoPreview] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('company');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [spotlightClient, setSpotlightClient] = useState<typeof clients[0] | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteInitialData, setInviteInitialData] = useState<InviteFormData | undefined>();
  const [generatingReportClientId, setGeneratingReportClientId] = useState<string | null>(null);

  const projectCountMap = useMemo(() =>
    projects.reduce<Record<string, number>>((acc, p) => { acc[p.clientId] = (acc[p.clientId] || 0) + 1; return acc; }, {}),
  [projects]);

  const activeProjectCountMap = useMemo(() =>
    projects.reduce<Record<string, number>>((acc, p) => {
      if (p.status === 'active' || p.status === 'risk') acc[p.clientId] = (acc[p.clientId] || 0) + 1;
      return acc;
    }, {}),
  [projects]);

  const riskProjectCountMap = useMemo(() =>
    projects.reduce<Record<string, number>>((acc, p) => {
      if (p.status === 'risk') acc[p.clientId] = (acc[p.clientId] || 0) + 1;
      return acc;
    }, {}),
  [projects]);

  // Composite health 0-100 per client
  const healthMap = useMemo(() => {
    const map = new Map<string, ClientHealth>();
    for (const c of clients) {
      map.set(c.id, calculateClientHealth(c.id, projects, healthSignals));
    }
    return map;
  }, [clients, projects, healthSignals]);

  const revenueMetricsMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calculateClientRevenueMetrics>>();
    for (const client of clients) {
      map.set(client.id, calculateClientRevenueMetrics(client, projects, financialSignals));
    }
    return map;
  }, [clients, projects, financialSignals]);

  const relationshipMap = useMemo(() => {
    const map = new Map<string, ClientRelationshipPulse>();
    for (const client of clients) {
      map.set(client.id, calculateClientRelationshipPulse(client.id, projects, relationshipSignals));
    }
    return map;
  }, [clients, projects, relationshipSignals]);

  const topRevenueClient = useMemo(() => {
    return [...revenueMetricsMap.values()]
      .filter((metrics) => metrics.received > 0)
      .sort((a, b) => b.received - a.received)[0];
  }, [revenueMetricsMap]);

  const attentionClients = useMemo(
    () => clients.filter(c => {
      const h = healthMap.get(c.id);
      return h && h.score !== null && h.score < 60;
    }).length,
    [clients, healthMap],
  );

  const staleClients = useMemo(
    () => clients.filter(c => relationshipMap.get(c.id)?.priority !== 'normal').length,
    [clients, relationshipMap],
  );

  // KPIs
  const totalProjects = projects.length;
  const clientsWithoutProject = clients.filter(c => !projectCountMap[c.id]).length;
  const totalBudget = projects.reduce((a, p) => a + p.budget, 0);
  const avgTicket = clients.length > 0 ? totalBudget / clients.length : 0;
  const riskClients = clients.filter(c => (riskProjectCountMap[c.id] || 0) > 0).length;

  const filtered = useMemo(() => {
    let result = clients;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(c => c.company.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
    }
    if (statusFilter === 'attention') result = result.filter(c => {
      const h = healthMap.get(c.id);
      return h && h.score !== null && h.score < 60;
    });
    if (statusFilter === 'stale') result = result.filter(c => relationshipMap.get(c.id)?.priority !== 'normal');
    if (statusFilter === 'risk') result = result.filter(c => (riskProjectCountMap[c.id] || 0) > 0);
    if (statusFilter === 'no_project') result = result.filter(c => !projectCountMap[c.id]);

    result = [...result].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'company') cmp = a.company.localeCompare(b.company);
      else if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'projects') cmp = (projectCountMap[a.id] || 0) - (projectCountMap[b.id] || 0);
      else if (sortKey === 'health') {
        const ha = healthMap.get(a.id)?.score ?? -1;
        const hb = healthMap.get(b.id)?.score ?? -1;
        cmp = ha - hb;
      } else if (sortKey === 'relationship') {
        const priorityWeight = { critical: 0, warning: 1, normal: 2 };
        const ra = relationshipMap.get(a.id);
        const rb = relationshipMap.get(b.id);
        cmp = (priorityWeight[ra?.priority || 'normal'] - priorityWeight[rb?.priority || 'normal']) || ((rb?.staleDays ?? -1) - (ra?.staleDays ?? -1));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return result;
  }, [clients, search, statusFilter, sortKey, sortDir, projectCountMap, riskProjectCountMap, healthMap, relationshipMap]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    return sortDir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />;
  }

  function openEdit(id: string) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    setEditId(id); setEditName(c.name); setEditCompany(c.company);
    setEditCnpj(c.cnpj || ''); setEditEmail(c.email); setEditPhone(c.phone || '');
    setEditLogoUrl(c.logoUrl || null); setEditLogoFile(null);
    setEditLogoPreview(c.logoUrl || null);
  }

  async function handleEditSave() {
    if (!editId || !editName.trim() || !editCompany.trim() || !editEmail.trim()) {
      toast({ title: 'Preencha os campos obrigatórios', variant: 'destructive' }); return;
    }

    let logoUrl = editLogoUrl;

    if (editLogoFile) {
      setUploadingLogo(true);
      const ext = editLogoFile.name.split('.').pop() || 'png';
      const path = `logos/${editId}_${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('company-assets').upload(path, editLogoFile, { upsert: true });
      if (uploadError) {
        setUploadingLogo(false);
        toast({ title: 'Erro no upload do logo', description: uploadError.message, variant: 'destructive' });
        return;
      }
      const { data: urlData } = supabase.storage.from('company-assets').getPublicUrl(path);
      logoUrl = urlData.publicUrl;
      setUploadingLogo(false);
    }

    updateClientMutation.mutate(
      { id: editId, name: editName.trim(), company: editCompany.trim(), cnpj: editCnpj.trim() || undefined, email: editEmail.trim(), phone: editPhone.trim() || undefined, logo_url: logoUrl },
      { onSuccess: () => setEditId(null) }
    );
  }

  function handleDelete() {
    if (!deleteId) return;
    const c = clients.find(x => x.id === deleteId);
    if ((projectCountMap[deleteId] || 0) > 0) {
      toast({ title: 'Não é possível excluir', description: `"${c?.company}" possui projetos vinculados.`, variant: 'destructive' });
      setDeleteId(null); return;
    }
    deleteClientMutation.mutate(deleteId, { onSuccess: () => setDeleteId(null), onError: () => setDeleteId(null) });
  }

  function getPrimaryClientProject(clientId: string) {
    const clientProjects = projects.filter((p) => p.clientId === clientId);
    return clientProjects.find((p) => p.status === 'risk') || clientProjects.find((p) => p.status === 'active') || clientProjects[0];
  }

  function openInviteForClient(clientId: string) {
    const c = clients.find((x) => x.id === clientId);
    const clientProjects = projects.filter((p) => p.clientId === clientId).map((p) => p.id);
    setInviteInitialData({
      accountType: 'client',
      companyId: clientId,
      projectIds: clientProjects,
      name: c?.name || '',
      email: c?.email || '',
      role: '',
      phone: c?.phone || '',
      portalRole: 'acompanhante',
      internalAccessLevel: 'engineer',
    });
    setInviteOpen(true);
  }

  async function handleInviteSubmit(data: InviteFormData) {
    try {
      const { data: result, error } = await supabase.functions.invoke('invite-user', {
        body: {
          email: data.email,
          fullName: data.name,
          title: data.role,
          phone: data.phone || '',
          accountType: 'client',
          clientId: data.companyId,
          projectIds: data.projectIds,
          portalRole: data.portalRole,
        },
      });
      if (error) throw error;
      if (result?.error) throw new Error(result.error);
      toast({ title: 'Convite enviado', description: `Convite enviado para ${data.email}` });
    } catch (err: any) {
      toast({ title: 'Erro ao convidar', description: err?.message || 'Tente novamente.', variant: 'destructive' });
    }
  }

  async function generateClientReport(clientId: string) {
    const project = getPrimaryClientProject(clientId);
    if (!project) {
      toast({ title: 'Sem projeto vinculado', description: 'Cadastre uma obra antes de gerar o relatório.', variant: 'destructive' });
      return;
    }
    setGeneratingReportClientId(clientId);
    try {
      const { data, error } = await supabase.functions.invoke('generate-report', { body: { projectId: project.id } });
      if (error) throw error;
      const blob = new Blob([data.html], { type: 'text/html' });
      window.open(URL.createObjectURL(blob), '_blank');
      toast({ title: 'Relatório gerado', description: `Relatório de ${project.name} aberto em uma nova aba.` });
    } catch (err) {
      toast({ title: 'Erro ao gerar relatório', variant: 'destructive' });
    } finally {
      setGeneratingReportClientId(null);
    }
  }

  function goToProjectAction(clientId: string, tab: 'approvals' | 'overview' = 'overview') {
    const project = getPrimaryClientProject(clientId);
    if (!project) {
      toast({ title: 'Sem projeto vinculado', description: 'Cadastre uma obra antes de abrir esta ação.', variant: 'destructive' });
      return;
    }
    navigate(`/internal/projects/${project.id}${tab === 'approvals' ? '?tab=approvals' : ''}`);
  }

  function QuickActionsMenuItems({ clientId }: { clientId: string }) {
    const c = clients.find((x) => x.id === clientId);
    return (
      <>
        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate('/internal/chat'); }}><MessageSquare className="h-4 w-4 mr-2" /> Enviar mensagem</DropdownMenuItem>
        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate('/internal/agenda'); }}><CalendarPlus className="h-4 w-4 mr-2" /> Agendar reunião</DropdownMenuItem>
        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); goToProjectAction(clientId, 'approvals'); }}><CheckCircle2 className="h-4 w-4 mr-2" /> Solicitar aprovação</DropdownMenuItem>
        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); generateClientReport(clientId); }} disabled={generatingReportClientId === clientId}><FileText className="h-4 w-4 mr-2" /> Gerar relatório</DropdownMenuItem>
        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openInviteForClient(clientId); }}><UserPlus className="h-4 w-4 mr-2" /> Convidar usuário</DropdownMenuItem>
        {c?.email && <DropdownMenuItem onClick={(e) => e.stopPropagation()} asChild><a href={`mailto:${c.email}`}><Mail className="h-4 w-4 mr-2" /> E-mail direto</a></DropdownMenuItem>}
      </>
    );
  }

  function ObrasCell({ clientId }: { clientId: string }) {
    const total = projectCountMap[clientId] || 0;
    const active = activeProjectCountMap[clientId] || 0;
    const risk = riskProjectCountMap[clientId] || 0;
    if (total === 0) return <span className="text-[12px] text-muted-foreground">—</span>;
    return (
      <div className="flex items-center gap-1.5 text-[12px] tabular-nums">
        {risk > 0 && <span className="inline-block h-1.5 w-1.5 rounded-full bg-destructive" aria-hidden />}
        <span className="text-foreground font-medium">{total}</span>
        {active > 0 && <span className="text-muted-foreground">· {active} ativ{active > 1 ? 'as' : 'a'}</span>}
        {risk > 0 && <span className="text-destructive">· {risk} risco</span>}
      </div>
    );
  }

  function StatusCell({ health }: { health?: ClientHealth }) {
    if (!health || health.score === null) {
      return <span className="text-[12px] text-muted-foreground">—</span>;
    }
    const tone =
      health.tone === 'healthy' ? 'bg-emerald-500'
      : health.tone === 'critical' ? 'bg-destructive'
      : health.tone === 'warning' ? 'bg-amber-500'
      : 'bg-muted-foreground/50';
    return (
      <div className="inline-flex items-center gap-1.5 text-[12px] text-foreground">
        <span className={cn('h-1.5 w-1.5 rounded-full', tone)} aria-hidden />
        {health.label}
      </div>
    );
  }

  function LastTouchCell({ pulse }: { pulse?: ClientRelationshipPulse }) {
    if (!pulse) return <span className="text-[12px] text-muted-foreground">—</span>;
    const dot =
      pulse.priority === 'critical' ? 'bg-destructive'
      : pulse.priority === 'warning' ? 'bg-amber-500'
      : null;
    return (
      <div className="min-w-[160px] max-w-[220px]">
        <div className="inline-flex items-center gap-1.5 text-[12px] text-foreground">
          {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dot)} aria-hidden />}
          {pulse.lastTouchLabel}
        </div>
        <div className="text-[11px] text-muted-foreground truncate">{pulse.nextActionLabel}</div>
      </div>
    );
  }

  function RevenueStrip() {
    const metrics = [...revenueMetricsMap.values()];
    const totalReceived = metrics.reduce((sum, m) => sum + m.received, 0);
    const top = metrics.filter((m) => m.received > 0).sort((a, b) => b.received - a.received).slice(0, 3);
    // sparkline: revenue per client (top 12), sorted desc
    const series = metrics
      .filter((m) => m.received > 0)
      .sort((a, b) => b.received - a.received)
      .slice(0, 12)
      .map((m, i) => ({ i, v: m.received }));
    if (totalReceived === 0) return null;
    return (
      <div className="flex items-center gap-5 border-y border-border py-2.5">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Receita recebida</span>
          <span className="text-[13px] font-semibold tabular-nums text-foreground">{formatCurrency(totalReceived)}</span>
        </div>
        {series.length > 1 && (
          <div className="h-10 sm:h-8 w-32 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                <Area type="monotone" dataKey="v" stroke="hsl(var(--primary))" strokeWidth={1} fill="hsl(var(--primary) / 0.08)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
        {top.length > 0 && (
          <div className="hidden md:flex items-center gap-3 text-[12px] text-muted-foreground min-w-0">
            <span className="uppercase tracking-wider text-[10px]">Top</span>
            {top.map((m, idx) => (
              <span key={m.clientId} className="inline-flex items-center gap-1 min-w-0">
                {idx > 0 && <span className="text-muted-foreground/40">·</span>}
                <span className="text-foreground font-medium truncate max-w-[140px]">{m.company}</span>
                <span className="tabular-nums">{formatCurrency(m.received)}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  const filterChips: { key: StatusFilter; label: string; count?: number }[] = [
    { key: 'all', label: 'Todas' },
    { key: 'attention', label: 'Atenção primeiro', count: attentionClients },
    { key: 'stale', label: 'Relacionamento', count: staleClients },
    { key: 'risk', label: 'Com risco', count: riskClients },
    { key: 'no_project', label: 'Sem projeto', count: clientsWithoutProject },
  ];

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card space-y-4">
        <motion.div {...fadeUp} className="flex items-end justify-between">
          <div>
          <h1 className="text-[15px] font-semibold text-foreground tracking-tight">Empresas</h1>
          <p className="text-[12px] text-muted-foreground mt-0.5 font-mono-data">
            <span className="tabular-nums text-foreground">{clients.length}</span> empresas
            <span className="text-muted-foreground/60"> · </span>
            <span className="tabular-nums text-foreground">{totalProjects}</span> obras
            {riskClients > 0 && (
              <>
                <span className="text-muted-foreground/60"> · </span>
                <span className="tabular-nums text-foreground font-medium">{riskClients}</span> com risco
              </>
            )}
            {clientsWithoutProject > 0 && (
              <>
                <span className="text-muted-foreground/60"> · </span>
                <span className="tabular-nums text-muted-foreground">{clientsWithoutProject}</span> sem obra
              </>
            )}
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} size="sm" className="h-10 sm:h-8 gap-1.5">
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Nova empresa</span>
          <span className="sm:hidden">Nova</span>
        </Button>
      </motion.div>

      {/* Search + Segmented filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar empresa, contato ou email..."
            className="pl-9 h-10 sm:h-8 text-[13px] bg-card border-border placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-ring focus-visible:border-ring"
          />
        </div>
        <div className="inline-flex h-10 sm:h-8 items-center rounded-[6px] border border-border bg-card p-0.5 self-start sm:self-auto overflow-x-auto">
          {filterChips.map((chip) => {
            const active = statusFilter === chip.key;
            return (
              <button
                key={chip.key}
                onClick={() => setStatusFilter(active && chip.key !== 'all' ? 'all' : chip.key)}
                className={cn(
                  'h-7 px-3 rounded-[4px] text-[12px] font-medium transition-colors whitespace-nowrap inline-flex items-center',
                  active
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {chip.label}
                {chip.count !== undefined && chip.count > 0 && (
                  <span className="ml-1.5 text-[11px] tabular-nums opacity-60">{chip.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 px-5 md:px-7 py-5 space-y-6 overflow-y-auto md:overflow-hidden">
      {/* Mobile: Cards */}
      {isMobile ? (
        <div className="space-y-3">
          {filtered.length === 0 && (
            <div className="text-center py-12">
              {clients.length === 0 ? (
                <div className="flex flex-col items-center gap-3">
                  <ClientAvatar company="?" className="h-10 w-10 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">Nenhuma empresa cadastrada.</p>
                  <Button variant="outline" size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5"><Plus className="h-4 w-4" /> Nova Empresa</Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhuma empresa encontrada.</p>
              )}
            </div>
          )}
          {filtered.map((c) => (
            <div
              key={c.id}
              onClick={() => setSpotlightClient(c)}
              className="bg-card border border-border rounded-[6px] p-3.5 cursor-pointer transition-colors hover:bg-muted/40 active:bg-muted/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ClientAvatar company={c.company} logoUrl={c.logoUrl} className="h-9 w-9 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-foreground truncate">{c.company}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{c.name}{c.cnpj ? ` · ${c.cnpj}` : ''}</p>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <QuickActionsMenuItems clientId={c.id} />
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => openEdit(c.id)}><Pencil className="h-4 w-4 mr-2" /> Editar</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(c.id)}><Trash2 className="h-4 w-4 mr-2" /> Excluir</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[12px]">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Status</div>
                  <StatusCell health={healthMap.get(c.id)} />
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Obras</div>
                  <ObrasCell clientId={c.id} />
                </div>
                <div className="col-span-2">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Última interação</div>
                  <LastTouchCell pulse={relationshipMap.get(c.id)} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Desktop: Table */
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.2 }}
          className="hidden md:flex flex-col flex-1 border border-border rounded-[6px] bg-card overflow-hidden min-h-0"
        >
          <div className="flex-1 overflow-x-auto overflow-y-auto min-h-0">
          <Table className="relative">
            <TableHeader className="bg-secondary/30 sticky top-0 z-sticky shadow-[0_1px_0_0_hsl(var(--border))]">
              <TableRow>
                <TableHead>
                  <button onClick={() => toggleSort('company')} className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
                    Empresa <SortIcon col="company" />
                  </button>
                </TableHead>
                <TableHead className="w-[150px]">CNPJ</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead className="w-[170px]">
                  <button onClick={() => toggleSort('projects')} className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
                    Obras <SortIcon col="projects" />
                  </button>
                </TableHead>
                <TableHead className="w-[120px]">
                  <button onClick={() => toggleSort('health')} className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
                    Status <SortIcon col="health" />
                  </button>
                </TableHead>
                <TableHead className="w-[220px]">
                  <button onClick={() => toggleSort('relationship')} className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
                    Última interação <SortIcon col="relationship" />
                  </button>
                </TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-12">
                    {clients.length === 0 ? (
                      <div className="flex flex-col items-center gap-3">
                        <ClientAvatar company="?" className="h-10 w-10" />
                        <p>Nenhuma empresa cadastrada ainda.</p>
                        <Button variant="outline" size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5"><Plus className="h-4 w-4" /> Nova Empresa</Button>
                      </div>
                    ) : 'Nenhuma empresa encontrada.'}
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((c) => (
                <TableRow
                  key={c.id}
                  onClick={() => setSpotlightClient(c)}
                  className="group hover:bg-muted/40 transition-colors cursor-pointer border-b border-border last:border-0"
                >
                  <TableCell>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ClientAvatar company={c.company} logoUrl={c.logoUrl} className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-foreground truncate">{c.company}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{c.name}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono tabular-nums text-[11px] text-muted-foreground">{c.cnpj || '—'}</TableCell>
                  <TableCell>
                    <div className="text-[12px] text-foreground truncate max-w-[220px]">{c.email}</div>
                    {c.phone && <div className="text-[11px] text-muted-foreground tabular-nums">{c.phone}</div>}
                  </TableCell>
                  <TableCell><ObrasCell clientId={c.id} /></TableCell>
                  <TableCell><StatusCell health={healthMap.get(c.id)} /></TableCell>
                  <TableCell><LastTouchCell pulse={relationshipMap.get(c.id)} /></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <QuickActionsMenuItems clientId={c.id} />
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEdit(c.id); }}><Pencil className="h-4 w-4 mr-2" /> Editar</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onClick={(e) => { e.stopPropagation(); setDeleteId(c.id); }}><Trash2 className="h-4 w-4 mr-2" /> Excluir</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </motion.div>
      )}

      {/* Spotlight Drawer */}
      <ClientSpotlightDrawer
        client={spotlightClient}
        projects={projects}
        open={!!spotlightClient}
        onClose={() => setSpotlightClient(null)}
        onMessage={() => navigate('/internal/chat')}
        onSchedule={() => navigate('/internal/agenda')}
        onApproval={() => spotlightClient && goToProjectAction(spotlightClient.id, 'approvals')}
        onReport={() => spotlightClient && generateClientReport(spotlightClient.id)}
        onInvite={() => spotlightClient && openInviteForClient(spotlightClient.id)}
        isGeneratingReport={!!spotlightClient && generatingReportClientId === spotlightClient.id}
        revenueMetrics={spotlightClient ? revenueMetricsMap.get(spotlightClient.id) : undefined}
        relationshipPulse={spotlightClient ? relationshipMap.get(spotlightClient.id) : undefined}
      />

      <CreateClientDialog open={createOpen} onOpenChange={setCreateOpen} />

      <InviteUserWizard open={inviteOpen} onOpenChange={setInviteOpen} onSubmit={handleInviteSubmit} initialData={inviteInitialData} lockAccountType="client" />

      {/* Edit Dialog */}
      <Dialog open={!!editId} onOpenChange={(open) => { if (!open) setEditId(null); }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Editar Empresa</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {/* Logo upload */}
            <div className="space-y-2">
              <Label>Logo da empresa</Label>
              <div className="flex items-center gap-4">
                <div className="relative h-16 w-16 rounded-md border border-border bg-muted/30 flex items-center justify-center overflow-hidden shrink-0">
                  {editLogoPreview ? (
                    <>
                      <img src={editLogoPreview} alt="Logo" className="h-full w-full object-contain" />
                      <button
                        type="button"
                        onClick={() => { setEditLogoFile(null); setEditLogoPreview(null); setEditLogoUrl(null); }}
                        className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <Upload className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {editLogoPreview ? 'Trocar logo' : 'Enviar logo'}
                  </Button>
                  <p className="text-[10px] text-muted-foreground">PNG, JPG ou SVG. Máx 2MB.</p>
                </div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 2 * 1024 * 1024) {
                      toast({ title: 'Arquivo muito grande', description: 'O logo deve ter no máximo 2MB.', variant: 'destructive' });
                      return;
                    }
                    setEditLogoFile(file);
                    setEditLogoPreview(URL.createObjectURL(file));
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Nome do contato *</Label><Input value={editName} onChange={(e) => setEditName(e.target.value)} /></div>
              <div className="space-y-2"><Label>Empresa *</Label><Input value={editCompany} onChange={(e) => setEditCompany(e.target.value)} /></div>
              <div className="space-y-2"><Label>CNPJ</Label><Input value={editCnpj} onChange={(e) => setEditCnpj(e.target.value)} placeholder="00.000.000/0000-00" /></div>
              <div className="space-y-2"><Label>Email *</Label><Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} /></div>
              <div className="space-y-2 sm:col-span-2"><Label>Telefone</Label><Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} /></div>
            </div>
            <div className="mt-8 pt-8 border-t border-border">
              <Label className="mb-3 block">Portal da Transparência (CGU)</Label>
              <CguPanel cnpj={editCnpj} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditId(null)} disabled={uploadingLogo}>Cancelar</Button>
            <Button onClick={handleEditSave} disabled={uploadingLogo || updateClientMutation.isPending}>
              {uploadingLogo ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" />Enviando logo...</> : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => { if (!open) { setDeleteId(null); setDeleteConfirmName(''); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir empresa?</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <span className="block">Esta ação não pode ser desfeita. Todos os dados da empresa serão removidos permanentemente.</span>
              <span className="block text-sm">Para confirmar, digite <span className="font-semibold text-foreground">"{clients.find(c => c.id === deleteId)?.company}"</span> abaixo:</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input value={deleteConfirmName} onChange={(e) => setDeleteConfirmName(e.target.value)} placeholder="Digite o nome da empresa" className="mt-1" autoFocus />
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteConfirmName('')}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteClientMutation.isPending || deleteConfirmName !== clients.find(c => c.id === deleteId)?.company}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-40"
            >
              {deleteClientMutation.isPending ? 'Excluindo...' : 'Excluir permanentemente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>
    </div>
  );
}
