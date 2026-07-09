import { useState, useMemo, useEffect } from 'react';
import { useManagedUsersQuery, useBanUser, useUnbanUser, useDeleteManagedUser, useResendInvite } from '@/hooks/useManagedUsers';
import { supabase } from '@/integrations/supabase/client';
import { useClientsQuery } from '@/hooks/useSupabaseData';
import { InviteUserWizard, type InviteFormData } from '@/components/InviteUserWizard';
import { EditUserDialog } from '@/components/users/EditUserDialog';
import { useIsMobile } from '@/hooks/use-mobile';
import type { ManagedUser, ManagedUserStatus } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { UserAvatar } from '@/components/UserAvatar';
import { motion } from 'framer-motion';
import {
  ArrowDown, ArrowUp, ArrowUpDown, Building2, Copy, MoreHorizontal,
  Mail, Search, Send, ShieldCheck, ShieldOff, ShieldAlert, Pencil,
  Trash2, UserPlus, Phone, Users, CheckCircle2, Clock, Ban,
} from 'lucide-react';

const statusTabs: { value: string; label: string; icon: typeof Users }[] = [
  { value: 'all', label: 'Todos', icon: Users },
  { value: 'invited', label: 'Convidados', icon: Clock },
  { value: 'active', label: 'Ativos', icon: CheckCircle2 },
  { value: 'banned', label: 'Suspensos', icon: Ban },
];

const portalRoleLabels: Record<string, string> = {
  contato_principal: 'Contato Principal',
  acompanhante: 'Acompanhante',
  aprovador: 'Aprovador',
  observador: 'Observador',
};

function StatusBadgeUser({ status }: { status: ManagedUserStatus }) {
  const config = {
    active: { label: 'Ativo', className: 'bg-status-success/10 text-status-success border-status-success/20' },
    invited: { label: 'Convidado', className: 'bg-status-warning/10 text-status-warning border-status-warning/20' },
    banned: { label: 'Suspenso', className: 'bg-destructive/10 text-destructive border-destructive/20' },
  }[status];

  return (
    <Badge variant="outline" className={`text-[10px] font-semibold px-2 py-0.5 ${config.className}`}>
      {config.label}
    </Badge>
  );
}

type SortKey = 'fullName' | 'email' | 'company' | 'createdAt' | 'lastSignInAt';

export default function InternalUsers() {
  const { data: users = [], isLoading } = useManagedUsersQuery();
  const { data: clients = [] } = useClientsQuery();
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const banUser = useBanUser();
  const unbanUser = useUnbanUser();
  const deleteManagedUser = useDeleteManagedUser();
  const resendInvite = useResendInvite();

  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortAsc, setSortAsc] = useState(false);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [editTarget, setEditTarget] = useState<ManagedUser | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | undefined>();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id));
  }, []);

  // Filtering
  const filtered = useMemo(() => {
    let list = [...users];

    // Status tab
    if (tab !== 'all') list = list.filter((u) => u.status === tab);

    // Company filter
    if (companyFilter !== 'all') list = list.filter((u) => u.clientId === companyFilter);

    // Role filter
    if (roleFilter !== 'all') list = list.filter((u) => u.accountType === roleFilter);

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.company || '').toLowerCase().includes(q)
      );
    }

    // Sort
    list.sort((a, b) => {
      const va = (a[sortKey] || '') as string;
      const vb = (b[sortKey] || '') as string;
      const cmp = va.localeCompare(vb);
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [users, tab, search, companyFilter, roleFilter, sortKey, sortAsc]);

  const counts = (s: string) => s === 'all' ? users.length : users.filter((u) => u.status === s).length;

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ArrowUpDown className="h-3 w-3 ml-1 text-muted-foreground/40" />;
    return sortAsc ? <ArrowUp className="h-3 w-3 ml-1 text-primary" /> : <ArrowDown className="h-3 w-3 ml-1 text-primary" />;
  }

  // Unique companies for filter
  const uniqueCompanies = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => { if (u.clientId && u.company) map.set(u.clientId, u.company); });
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [users]);

  function copyActivationLink(userId: string) {
    navigator.clipboard.writeText(`${window.location.origin}/activate?token=${userId}`).then(() => {
      toast({ title: 'Link copiado' });
    });
  }

  async function handleWizardSubmit(data: InviteFormData) {
    try {
      const { data: result, error } = await supabase.functions.invoke('invite-user', {
        body: {
          email: data.email,
          fullName: data.name,
          title: data.role,
          phone: data.phone || '',
          accountType: data.accountType,
          clientId: data.companyId,
          projectIds: data.projectIds,
          portalRole: data.portalRole,
          internalAccessLevel: data.internalAccessLevel,
        },
      });
      if (error) throw error;
      if (result?.error) throw new Error(result.error);
      toast({ title: 'Convite enviado', description: `Convite enviado para ${data.email}` });
    } catch (err: any) {
      toast({ title: 'Erro ao convidar', description: err?.message || 'Tente novamente.', variant: 'destructive' });
    }
  }

  function handleDelete() {
    if (!deleteTarget) return;
    deleteManagedUser.mutate(deleteTarget.id);
    setDeleteTarget(null);
    setDeleteConfirmName('');
  }

  // Summary strip
  const totalUsers = users.length;
  const activeCount = users.filter(u => u.status === 'active').length;
  const invitedCount = users.filter(u => u.status === 'invited').length;
  const bannedCount = users.filter(u => u.status === 'banned').length;

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      <div className="flex-shrink-0 px-5 md:px-8 pt-5 pb-4 border-b border-border bg-card space-y-4">
      {/* Dense single-line header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div className="flex items-baseline gap-4 flex-wrap">
          <h1 className="text-foreground" style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.01em' }}>
            Usuários
          </h1>
          <div className="flex items-center gap-3 text-[12px] text-muted-foreground">
            <span><span className="font-mono-data text-foreground">{isLoading ? '–' : totalUsers}</span> total</span>
            <span className="text-border">·</span>
            <span><span className="font-mono-data text-foreground">{isLoading ? '–' : activeCount}</span> ativos</span>
            <span className="text-border">·</span>
            <span><span className="font-mono-data text-foreground">{isLoading ? '–' : invitedCount}</span> convidados</span>
            {bannedCount > 0 && (
              <>
                <span className="text-border">·</span>
                <span><span className="font-mono-data text-destructive">{bannedCount}</span> suspensos</span>
              </>
            )}
          </div>
        </div>
        <Button onClick={() => setWizardOpen(true)} size="sm" className="h-10 sm:h-8 gap-1.5 rounded-[6px] self-start md:self-auto">
          <UserPlus className="h-3.5 w-3.5" />
          Convidar usuário
        </Button>
      </div>

      {/* Status filter chips */}
      <div className="flex items-center gap-1 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
        {statusTabs.map((t) => {
          const active = tab === t.value;
          return (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`h-7 px-2.5 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1.5 border transition-colors shrink-0 ${
                active
                  ? 'bg-foreground text-background border-foreground'
                  : 'bg-transparent text-muted-foreground border-border hover:text-foreground hover:border-foreground/30'
              }`}
            >
              {t.label}
              <span className={`font-mono-data text-[11px] ${active ? 'opacity-70' : 'opacity-60'}`}>
                {counts(t.value)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters row */}
      <div className="flex flex-col md:flex-row gap-2">
        <div className="relative md:max-w-xs flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nome, email ou empresa"
            className="pl-8 h-10 sm:h-8 text-[13px] rounded-[6px] bg-card border-border placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-ring focus-visible:border-ring"
          />
        </div>
        <Select value={companyFilter} onValueChange={setCompanyFilter}>
          <SelectTrigger className="w-full md:w-[200px] h-10 sm:h-8 text-[13px] rounded-[6px] bg-card border-border">
            <Building2 className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Empresa" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas empresas</SelectItem>
            {uniqueCompanies.map(([id, name]) => (
              <SelectItem key={id} value={id}>{name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-full md:w-[160px] h-10 sm:h-8 text-[13px] rounded-[6px] bg-card border-border">
            <ShieldCheck className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos tipos</SelectItem>
            <SelectItem value="client">Cliente</SelectItem>
            <SelectItem value="internal">Interno</SelectItem>
          </SelectContent>
        </Select>
      </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 px-5 md:px-8 py-5 space-y-5">
      {/* Loading skeleton */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : isMobile ? (
        /* Mobile: Cards */
        <div className="space-y-3">
          {filtered.length === 0 && (
            <p className="text-center text-muted-foreground py-12 text-sm">Nenhum usuário encontrado.</p>
          )}
          {filtered.map((u, i) => (
            <motion.div
              key={u.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: i * 0.04 }}
              className="panel p-4"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar name={u.fullName} avatarUrl={u.avatarUrl} className="h-10 w-10" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{u.fullName || 'Sem nome'}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{u.title || u.accountType}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadgeUser status={u.status} />
                  <UserActionMenu user={u} onEdit={() => setEditTarget(u)} onBan={() => banUser.mutate(u.id)} onUnban={() => unbanUser.mutate(u.id)} onResend={() => resendInvite.mutate(u.id)} onCopyLink={() => copyActivationLink(u.id)} onDelete={() => setDeleteTarget(u)} />
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Mail className="h-3 w-3 shrink-0" />
                  <span className="font-mono-data truncate">{u.email}</span>
                </div>
                {u.company && (
                  <div className="flex items-center gap-1.5">
                    <Building2 className="h-3 w-3 shrink-0" />
                    <span>{u.company}</span>
                  </div>
                )}
                {u.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3 shrink-0" />
                    <span className="font-mono-data">{u.phone}</span>
                  </div>
                )}
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[10px]">{portalRoleLabels[u.portalRole] || u.portalRole}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {u.accountType === 'internal' ? 'Interno' : 'Cliente'}
                  </Badge>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        /* Desktop: Table */
        <div className="border border-border rounded-lg bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('fullName')}>
                  <div className="flex items-center">Nome <SortIcon col="fullName" /></div>
                </TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('email')}>
                  <div className="flex items-center">Email <SortIcon col="email" /></div>
                </TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('company')}>
                  <div className="flex items-center">Empresa <SortIcon col="company" /></div>
                </TableHead>
                <TableHead>Papel</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="cursor-pointer select-none" onClick={() => toggleSort('lastSignInAt')}>
                  <div className="flex items-center">Último acesso <SortIcon col="lastSignInAt" /></div>
                </TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground py-12">
                    Nenhum usuário encontrado.
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((u, i) => (
                <motion.tr
                  key={u.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: i * 0.03 }}
                  className="group hover:bg-muted/50 transition-colors border-b border-border last:border-0"
                >
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <UserAvatar name={u.fullName} avatarUrl={u.avatarUrl} className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8" />
                      <span className="font-semibold text-[13px]">{u.fullName || 'Sem nome'}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono-data text-xs">{u.email}</TableCell>
                  <TableCell className="text-[13px]">{u.title || '-'}</TableCell>
                  <TableCell className="text-[13px]">{u.company || '-'}</TableCell>
                  <TableCell>
                    <span className="text-xs">{portalRoleLabels[u.portalRole] || u.portalRole}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px]">
                      {u.accountType === 'internal' ? 'Interno' : 'Cliente'}
                    </Badge>
                  </TableCell>
                  <TableCell><StatusBadgeUser status={u.status} /></TableCell>
                  <TableCell className="font-mono-data text-xs">
                    {u.lastSignInAt ? format(new Date(u.lastSignInAt), 'dd/MM/yyyy') : '-'}
                  </TableCell>
                  <TableCell>
                    <UserActionMenu user={u} onEdit={() => setEditTarget(u)} onBan={() => banUser.mutate(u.id)} onUnban={() => unbanUser.mutate(u.id)} onResend={() => resendInvite.mutate(u.id)} onCopyLink={() => copyActivationLink(u.id)} onDelete={() => setDeleteTarget(u)} />
                  </TableCell>
                </motion.tr>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <InviteUserWizard open={wizardOpen} onOpenChange={setWizardOpen} onSubmit={handleWizardSubmit} />

      <EditUserDialog
        user={editTarget}
        open={!!editTarget}
        onOpenChange={(open) => { if (!open) setEditTarget(null); }}
        currentUserId={currentUserId}
      />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) { setDeleteTarget(null); setDeleteConfirmName(''); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir usuário?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é irreversível. O usuário <strong>{deleteTarget?.fullName}</strong> perderá todo o acesso ao sistema.
              <br /><br />
              Digite <strong>{deleteTarget?.fullName}</strong> para confirmar:
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            value={deleteConfirmName}
            onChange={(e) => setDeleteConfirmName(e.target.value)}
            placeholder="Nome do usuário"
            className="mt-2"
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteConfirmName !== deleteTarget?.fullName}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir permanentemente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>
    </div>
  );
}

function UserActionMenu({ user, onEdit, onBan, onUnban, onResend, onCopyLink, onDelete }: {
  user: ManagedUser;
  onEdit: () => void;
  onBan: () => void;
  onUnban: () => void;
  onResend: () => void;
  onCopyLink: () => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onEdit}>
          <Pencil className="h-4 w-4 mr-2" /> Editar usuário
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {user.status === 'invited' && (
          <>
            <DropdownMenuItem onClick={onResend}>
              <Send className="h-4 w-4 mr-2" /> Reenviar convite
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onCopyLink}>
              <Copy className="h-4 w-4 mr-2" /> Copiar link de ativação
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {user.status === 'active' && (
          <DropdownMenuItem onClick={onBan}>
            <ShieldAlert className="h-4 w-4 mr-2" /> Suspender acesso
          </DropdownMenuItem>
        )}
        {user.status === 'banned' && (
          <DropdownMenuItem onClick={onUnban}>
            <ShieldCheck className="h-4 w-4 mr-2" /> Reativar acesso
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive" onClick={onDelete}>
          <Trash2 className="h-4 w-4 mr-2" /> Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
