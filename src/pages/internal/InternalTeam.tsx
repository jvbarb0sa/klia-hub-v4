import { useState, useMemo, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getStoreStages, useProjectStore } from '@/stores/projectStore';
import { useTeamStore } from '@/stores/teamStore';
import { useAddTeamMember, useUpdateTeamMember, useDeleteTeamMember } from '@/hooks/mutations';
import { usePresence } from '@/hooks/usePresence';
import { useAuth } from '@/components/AuthProvider';
import { EmptyState } from '@/components/EmptyState';
import { TeamMemberCard } from '@/components/team/TeamMemberCard';
import { TeamMemberRow } from '@/components/team/TeamMemberRow';
import { TeamSpotlightDialog } from '@/components/team/TeamSpotlightDialog';
import { TeamWorkloadChart } from '@/components/team/TeamWorkloadChart';
import { TeamAuditLog } from '@/components/team/TeamAuditLog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { TeamMember } from '@/types';
import { Plus, Search, Users, X, List, LayoutGrid, User, Briefcase, Mail, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const OVERLOAD_THRESHOLD = 4;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const InternalTeam = () => {
  const { members: teamMembers } = useTeamStore();
  const { projects } = useProjectStore();
  const stages = getStoreStages();
  const { user } = useAuth();
  const onlineUsers = usePresence(user?.id);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [isEmailDirty, setIsEmailDirty] = useState(false);

  // Heurística: Auto-gerar e-mail corporativo a partir do nome
  useEffect(() => {
    if (!isEmailDirty) {
      if (!name.trim()) {
        setEmail('');
        return;
      }
      const parts = name.trim().toLowerCase().split(/\s+/);
      const clean = (str: string) => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
      if (parts.length >= 2) {
        const first = clean(parts[0]);
        const last = clean(parts[parts.length - 1]);
        if (first && last) setEmail(`${first}.${last}@klengenharia.com.br`);
        else if (first) setEmail(`${first}@klengenharia.com.br`);
      } else if (parts.length === 1 && parts[0]) {
        const first = clean(parts[0]);
        if (first) setEmail(`${first}@klengenharia.com.br`);
      }
    }
  }, [name, isEmailDirty]);

  const [editMember, setEditMember] = useState<TeamMember | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editEmail, setEditEmail] = useState('');

  const isEmailValid = useMemo(() => !email.trim() || EMAIL_RE.test(email.trim()), [email]);
  const isEditEmailValid = useMemo(() => !editEmail.trim() || EMAIL_RE.test(editEmail.trim()), [editEmail]);

  const [deleteMember, setDeleteMember] = useState<TeamMember | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [successorId, setSuccessorId] = useState<string>('');
  const [spotlightMember, setSpotlightMember] = useState<TeamMember | null>(null);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>(() => {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem('team:viewMode') : null;
    return stored === 'grid' ? 'grid' : 'list';
  });
  useEffect(() => {
    try { window.localStorage.setItem('team:viewMode', viewMode); } catch (e) { console.warn(e); }
  }, [viewMode]);
  const hasFilters = search.trim().length > 0 || roleFilter !== null;
  const clearFilters = () => { setSearch(''); setRoleFilter(null); };

  const addMember = useAddTeamMember();
  const updateMember = useUpdateTeamMember();
  const removeMember = useDeleteTeamMember();

  const handleSubmit = () => {
    if (!name.trim() || !role.trim() || !email.trim()) return;
    addMember.mutate(
      { name: name.trim(), role: role.trim(), email: email.trim() },
      { onSuccess: () => { setName(''); setRole(''); setEmail(''); setIsEmailDirty(false); setOpen(false); } }
    );
  };

  const openEdit = useCallback((member: TeamMember) => {
    setEditMember(member);
    setEditName(member.name);
    setEditRole(member.role);
    setEditEmail(member.email);
  }, []);

  const handleEdit = () => {
    if (!editMember || !editName.trim() || !editRole.trim() || !editEmail.trim()) return;
    updateMember.mutate({ id: editMember.id, name: editName.trim(), role: editRole.trim(), email: editEmail.trim() });
    setEditMember(null);
  };

  const handleDelete = () => {
    if (!deleteMember) return;
    if (removeMember.isPending) return;
    const stagesCount = (memberStagesMap[deleteMember.id] || []).length;
    
    // Se tem etapas, precisa escolher um sucessor
    if (stagesCount > 0 && !successorId) return;
    // Se não tem etapas, precisa digitar o nome para confirmar
    if (stagesCount === 0 && deleteConfirmText.trim().toLowerCase() !== deleteMember.name.trim().toLowerCase()) return;

    removeMember.mutate(
      { id: deleteMember.id, successorId: stagesCount > 0 ? successorId : undefined },
      {
        onSettled: () => {
          setDeleteMember(null);
          setDeleteConfirmText('');
          setSuccessorId('');
        },
      }
    );
  };

  // Derived data
  const projectNames = useMemo(() => {
    const map: Record<string, string> = {};
    projects.forEach(p => { map[p.id] = p.name; });
    return map;
  }, [projects]);

  const memberStagesMap = useMemo(() => {
    const map: Record<string, typeof stages> = {};
    teamMembers.forEach(m => {
      map[m.id] = stages.filter(s => s.leaderId === m.id || s.memberIds.includes(m.id));
    });
    return map;
  }, [teamMembers, stages]);

  const uniqueRoles = useMemo(() => {
    const set = new Set(teamMembers.map(m => m.role));
    return [...set].sort();
  }, [teamMembers]);

  const filteredMembers = useMemo(() => {
    const q = search.toLowerCase();
    return teamMembers.filter(m => {
      if (search.trim() && !m.name.toLowerCase().includes(q) && !m.role.toLowerCase().includes(q) && !m.email.toLowerCase().includes(q)) return false;
      if (roleFilter && m.role !== roleFilter) return false;
      return true;
    });
  }, [teamMembers, search, roleFilter]);

  // KPI calculations
  const activeCount = useMemo(() =>
    teamMembers.filter(m => (memberStagesMap[m.id] || []).some(s => s.status === 'in_progress')).length,
    [teamMembers, memberStagesMap]
  );
  const overloadedCount = useMemo(() =>
    teamMembers.filter(m => (memberStagesMap[m.id] || []).filter(s => s.status === 'in_progress').length >= OVERLOAD_THRESHOLD).length,
    [teamMembers, memberStagesMap]
  );
  const idleCount = useMemo(() =>
    teamMembers.filter(m => (memberStagesMap[m.id] || []).length === 0).length,
    [teamMembers, memberStagesMap]
  );

  const spotlightStages = spotlightMember ? (memberStagesMap[spotlightMember.id] || []) : [];

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">
              Equipe
            </h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              <span className="font-mono text-foreground font-semibold">{teamMembers.length}</span> membros registrados no HUB
            </p>
          </div>
          <Button className="gap-1.5 h-10 sm:h-8 bg-primary hover:bg-primary/90" size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Adicionar membro
          </Button>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 p-5 md:p-7 space-y-5 md:space-y-6 pb-24 md:pb-7 overflow-y-auto">

      {teamMembers.length > 0 && (
        <>
          {/* Workload Distribution Chart */}
          <TeamWorkloadChart members={teamMembers} stages={stages} overloadThreshold={OVERLOAD_THRESHOLD} />

          {/* Toolbar */}
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            {/* Campo de busca */}
            <div className="relative flex items-center flex-1 h-10 pl-3 bg-card border border-border rounded-[4px] focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 transition-all">
              <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <Input
                placeholder="Buscar por nome, cargo ou e-mail"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="h-full border-0 bg-transparent text-[13px] px-2 focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none text-foreground placeholder:text-muted-foreground/50 w-full"
              />
            </div>

            {/* Filtros e Controles */}
            <div className="flex flex-wrap items-center gap-3">
              {uniqueRoles.length > 1 && (
                <Select value={roleFilter ?? '__all__'} onValueChange={(v) => setRoleFilter(v === '__all__' ? null : v)}>
                  <SelectTrigger className="w-full md:w-[190px] h-10 text-[13px] md:text-xs bg-card border border-border rounded-[4px] px-3 focus:ring-1 focus:ring-primary/20 focus:border-primary/50 hover:bg-muted/10 transition-all shadow-none">
                    <SelectValue placeholder="Todos os cargos" />
                  </SelectTrigger>
                  <SelectContent className="border border-border rounded-[4px] shadow-none bg-card">
                    <SelectItem value="__all__" className="text-xs focus:bg-muted/50 focus:text-foreground">
                      <span className="flex items-center justify-between gap-6 w-full">
                        <span>Todos os cargos</span>
                        <span className="text-[10px] tabular-nums text-muted-foreground/60 bg-muted/65 px-1.5 py-0.5 rounded-[3px] border border-border/20">({teamMembers.length})</span>
                      </span>
                    </SelectItem>
                    {uniqueRoles.map((r) => {
                      const count = teamMembers.filter(m => m.role === r).length;
                      return (
                        <SelectItem key={r} value={r} className="text-xs focus:bg-muted/50 focus:text-foreground">
                          <span className="flex items-center justify-between gap-6 w-full">
                            <span className="truncate">{r}</span>
                            <span className="text-[10px] tabular-nums text-muted-foreground/60 bg-muted/65 px-1.5 py-0.5 rounded-[3px] border border-border/20">({count})</span>
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}

              {hasFilters && (
                <div className="flex items-center gap-2 h-10">
                  <span className="h-full flex items-center px-2.5 text-[11px] font-mono-data text-muted-foreground bg-muted/20 border border-border/50 rounded-[4px] tabular-nums">
                    {filteredMembers.length} de {teamMembers.length}
                  </span>
                  <button
                    onClick={clearFilters}
                    className="h-full px-3 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/30 border border-border/50 hover:border-border/80 rounded-[4px] flex items-center gap-1 transition-all"
                  >
                    <X className="h-3.5 w-3.5" /> Limpar
                  </button>
                </div>
              )}

              {/* Toggle de visualização (controle segmentado premium) */}
              <div className="flex items-center gap-0.5 bg-muted/30 border border-border/40 rounded-[5px] p-0.5 h-10 shrink-0 ml-auto md:ml-0">
                <button
                  onClick={() => setViewMode('list')}
                  aria-label="Visualização em lista"
                  className={cn(
                    "h-full px-2.5 rounded-[3px] flex items-center justify-center transition-all duration-150",
                    viewMode === 'list' 
                      ? "bg-card border border-border/60 text-foreground font-medium" 
                      : "text-muted-foreground hover:text-foreground bg-transparent"
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  aria-label="Visualização em grade"
                  className={cn(
                    "h-full px-2.5 rounded-[3px] flex items-center justify-center transition-all duration-150",
                    viewMode === 'grid' 
                      ? "bg-card border border-border/60 text-foreground font-medium" 
                      : "text-muted-foreground hover:text-foreground bg-transparent"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <motion.div layout className="relative w-full flex-1">
          {viewMode === 'grid' ? (
            <motion.div layout key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredMembers.map((member, i) => (
                <motion.div layout key={member.id}>
                  <TeamMemberCard
                    member={member}
                    stages={memberStagesMap[member.id] || []}
                    projectNames={projectNames}
                    isOnline={onlineUsers.has(member.id)}
                    index={i}
                    onEdit={openEdit}
                    onDelete={setDeleteMember}
                    onSpotlight={setSpotlightMember}
                  />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div layout key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hidden md:flex flex-col flex-1 rounded-[6px] border border-border bg-card overflow-hidden min-h-0">
              {/* Header de colunas — desktop only */}
              <div className="flex-shrink-0 grid grid-cols-[auto_minmax(180px,1.4fr)_minmax(180px,1.2fr)_minmax(260px,1.4fr)_28px] items-center gap-3 px-3 h-10 border-b border-border bg-muted/40 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/90">
                <span className="w-7" aria-hidden />
                <span>Membro</span>
                <span>Contato</span>
                <span className="text-right">Indicadores</span>
                <span className="w-7 text-right">Ações</span>
              </div>
              <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0">
                <div className="flex flex-col">
                  {filteredMembers.map((member) => (
                    <TeamMemberRow
                      key={member.id}
                      member={member}
                      stages={memberStagesMap[member.id] || []}
                      projectNames={projectNames}
                      isOnline={onlineUsers.has(member.id)}
                      onEdit={openEdit}
                      onDelete={setDeleteMember}
                      onSpotlight={setSpotlightMember}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          </motion.div>

          {filteredMembers.length === 0 && (
            <p className="text-[12px] text-muted-foreground py-2">Nenhum profissional corresponde à busca.</p>
          )}
        </>
      )}

      {teamMembers.length === 0 && (
        <EmptyState
          icon={Users}
          title="Nenhum membro na equipe"
          description="Adicione membros da equipe para atribuí-los a etapas e projetos."
          actionLabel="Adicionar membro"
          onAction={() => setOpen(true)}
        />
      )}

      <TeamAuditLog />
      </div>

      {/* Spotlight Drawer */}
      <TeamSpotlightDialog
        member={spotlightMember}
        stages={spotlightStages}
        projectNames={projectNames}
        isOnline={spotlightMember ? onlineUsers.has(spotlightMember.id) : false}
        open={!!spotlightMember}
        onClose={() => setSpotlightMember(null)}
      />

      {/* Add Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md p-6 rounded-[6px] border border-border bg-card shadow-none">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-base font-semibold leading-none tracking-tight text-foreground">Novo Membro da Equipe</DialogTitle>
            <DialogDescription className="text-[11px] text-muted-foreground">Preencha os dados do novo integrante para adicioná-lo ao HUB.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Nome do Integrante</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
                <Input 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="Ex: João Silva" 
                  className="pl-9 h-10 text-[13px] rounded-[4px] border border-border bg-card placeholder:text-muted-foreground/35 focus-visible:ring-1 focus-visible:ring-primary/25 focus-visible:border-primary/50 focus-visible:ring-offset-0 focus-visible:outline-none transition-all"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Cargo / Função</Label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
                <Input 
                  value={role} 
                  onChange={(e) => setRole(e.target.value)} 
                  placeholder="Ex: Arquiteto Senior" 
                  className="pl-9 h-10 text-[13px] rounded-[4px] border border-border bg-card placeholder:text-muted-foreground/35 focus-visible:ring-1 focus-visible:ring-primary/25 focus-visible:border-primary/50 focus-visible:ring-offset-0 focus-visible:outline-none transition-all"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Arquiteto', 'Engenheiro Civil', 'Administrativo', 'Diretor'].map(r => (
                  <button 
                    key={r} 
                    onClick={() => setRole(r)} 
                    className={cn(
                      "text-[10px] px-2 py-0.5 rounded-[4px] border transition-all focus:outline-none focus:ring-1 focus:ring-primary/30",
                      role === r 
                        ? "bg-primary/10 border-primary/30 text-primary font-medium" 
                        : "border-border/50 bg-muted/20 text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">E-mail Corporativo</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
                <Input 
                  type="email" 
                  value={email} 
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setIsEmailDirty(true);
                  }} 
                  placeholder="email@empresa.com.br" 
                  className={cn(
                    "pl-9 h-10 text-[13px] rounded-[4px] border bg-card placeholder:text-muted-foreground/35 focus-visible:ring-offset-0 focus-visible:outline-none transition-all",
                    isEmailValid || !email
                      ? "border-border focus-visible:ring-1 focus-visible:ring-primary/25 focus-visible:border-primary/50" 
                      : "border-destructive/50 focus-visible:ring-1 focus-visible:ring-destructive/25 focus-visible:border-destructive/60 bg-destructive/5 text-destructive"
                  )}
                />
              </div>
              {!isEmailValid && email.length > 0 && (
                <p className="text-[10px] font-medium text-destructive mt-1 flex items-center gap-1.5">
                  <X className="h-3 w-3" /> E-mail em formato inválido.
                </p>
              )}
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => setOpen(false)}
              disabled={addMember.isPending}
              className="h-10 text-xs font-semibold px-4 rounded-[4px] border-border hover:bg-muted/40 transition-all"
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={!name.trim() || !role.trim() || !email.trim() || !isEmailValid || addMember.isPending}
              className="h-10 text-xs font-semibold px-4 rounded-[4px] bg-primary hover:bg-primary/90 text-primary-foreground transition-all disabled:opacity-40 disabled:bg-muted disabled:text-muted-foreground/75 disabled:border-border/50 disabled:cursor-not-allowed min-w-[100px]"
            >
              {addMember.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mx-auto" /> : "Adicionar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editMember} onOpenChange={(v) => !v && setEditMember(null)}>
        <DialogContent className="sm:max-w-md p-6 rounded-[6px] border border-border bg-card shadow-none">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-base font-semibold leading-none tracking-tight text-foreground">Editar Integrante</DialogTitle>
            <DialogDescription className="text-[11px] text-muted-foreground">Atualize os dados do profissional.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Nome do Integrante</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
                <Input 
                  value={editName} 
                  onChange={(e) => setEditName(e.target.value)} 
                  placeholder="Ex: João Silva" 
                  className="pl-9 h-10 text-[13px] rounded-[4px] border border-border bg-card placeholder:text-muted-foreground/35 focus-visible:ring-1 focus-visible:ring-primary/25 focus-visible:border-primary/50 focus-visible:ring-offset-0 focus-visible:outline-none transition-all"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Cargo / Função</Label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
                <Input 
                  value={editRole} 
                  onChange={(e) => setEditRole(e.target.value)} 
                  placeholder="Ex: Engenheiro Civil" 
                  className="pl-9 h-10 text-[13px] rounded-[4px] border border-border bg-card placeholder:text-muted-foreground/35 focus-visible:ring-1 focus-visible:ring-primary/25 focus-visible:border-primary/50 focus-visible:ring-offset-0 focus-visible:outline-none transition-all"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['Arquiteto', 'Engenheiro Civil', 'Administrativo', 'Diretor'].map(r => (
                  <button 
                    key={r} 
                    onClick={() => setEditRole(r)} 
                    className={cn(
                      "text-[10px] px-2 py-0.5 rounded-[4px] border transition-all focus:outline-none focus:ring-1 focus:ring-primary/30",
                      editRole === r 
                        ? "bg-primary/10 border-primary/30 text-primary font-medium" 
                        : "border-border/50 bg-muted/20 text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">E-mail Corporativo</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
                <Input 
                  type="email" 
                  value={editEmail} 
                  onChange={(e) => setEditEmail(e.target.value)} 
                  placeholder="email@empresa.com.br" 
                  className={cn(
                    "pl-9 h-10 text-[13px] rounded-[4px] border bg-card placeholder:text-muted-foreground/35 focus-visible:ring-offset-0 focus-visible:outline-none transition-all",
                    isEditEmailValid || !editEmail
                      ? "border-border focus-visible:ring-1 focus-visible:ring-primary/25 focus-visible:border-primary/50" 
                      : "border-destructive/50 focus-visible:ring-1 focus-visible:ring-destructive/25 focus-visible:border-destructive/60 bg-destructive/5 text-destructive"
                  )}
                />
              </div>
              {!isEditEmailValid && editEmail.length > 0 && (
                <p className="text-[10px] font-medium text-destructive mt-1 flex items-center gap-1.5">
                  <X className="h-3 w-3" /> E-mail em formato inválido.
                </p>
              )}
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => setEditMember(null)}
              disabled={updateMember.isPending}
              className="h-10 text-xs font-semibold px-4 rounded-[4px] border-border hover:bg-muted/40 transition-all"
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleEdit} 
              disabled={!editName.trim() || !editRole.trim() || !editEmail.trim() || !isEditEmailValid || updateMember.isPending}
              className="h-10 text-xs font-semibold px-4 rounded-[4px] bg-primary hover:bg-primary/90 text-primary-foreground transition-all disabled:opacity-40 disabled:bg-muted disabled:text-muted-foreground/75 disabled:border-border/50 disabled:cursor-not-allowed min-w-[100px]"
            >
              {updateMember.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mx-auto" /> : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Offboarding / Delete Confirmation */}
      <Dialog
        open={!!deleteMember}
        onOpenChange={(v) => {
          if (!v && !removeMember.isPending) {
            setDeleteMember(null);
            setDeleteConfirmText('');
            setSuccessorId('');
          }
        }}
      >
        <DialogContent className="sm:max-w-md p-6 rounded-[6px] border border-border bg-card shadow-none">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-base font-semibold leading-none tracking-tight text-foreground">
              {(deleteMember && (memberStagesMap[deleteMember.id] || []).length > 0) ? 'Offboarding de Membro' : 'Remover membro'}
            </DialogTitle>
            <DialogDescription className="text-[11px] text-muted-foreground">
              {deleteMember && (memberStagesMap[deleteMember.id] || []).length > 0 ? (
                <>
                  <span className="text-foreground font-medium block mt-1 mb-2">
                    {deleteMember.name} é responsável por {(memberStagesMap[deleteMember.id] || []).length} etapa(s) ativa(s).
                  </span>
                  Para remover este profissional, selecione quem assumirá suas responsabilidades:
                </>
              ) : (
                `Esta ação é permanente. ${deleteMember?.name} será removido da equipe.`
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-4">
            {deleteMember && (memberStagesMap[deleteMember.id] || []).length > 0 ? (
              <div className="space-y-1.5">
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">Sucessor</Label>
                <Select value={successorId} onValueChange={setSuccessorId}>
                  <SelectTrigger className="w-full h-10 text-[13px] bg-card border border-border rounded-[4px] px-3 focus:ring-1 focus:ring-primary/25 focus:border-primary/50 transition-all shadow-none">
                    <SelectValue placeholder="Selecione o sucessor" />
                  </SelectTrigger>
                  <SelectContent className="border border-border rounded-[4px] shadow-none bg-card">
                    {teamMembers.filter(m => m.id !== deleteMember.id).map(m => (
                      <SelectItem key={m.id} value={m.id} className="text-xs focus:bg-muted/50 focus:text-foreground">
                        <span className="flex items-center justify-between w-full pr-4">
                          <span>{m.name}</span>
                          <span className="text-muted-foreground text-[10px] ml-4">{m.role}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                  Digite <span className="font-mono-data text-foreground font-bold">{deleteMember?.name}</span> para confirmar
                </Label>
                <Input
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={deleteMember?.name}
                  autoComplete="off"
                  className="h-10 text-[13px] rounded-[4px] border border-border bg-card px-3 placeholder:text-muted-foreground/35 focus-visible:ring-1 focus-visible:ring-primary/25 focus-visible:border-primary/50 focus-visible:ring-offset-0 focus-visible:outline-none transition-all"
                />
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setDeleteMember(null);
                setDeleteConfirmText('');
                setSuccessorId('');
              }}
              disabled={removeMember.isPending}
              className="h-10 text-xs font-semibold px-4 rounded-[4px] border-border hover:bg-muted/40 transition-all"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleDelete}
              disabled={
                !deleteMember ||
                removeMember.isPending ||
                ((memberStagesMap[deleteMember.id] || []).length > 0
                  ? !successorId
                  : deleteConfirmText.trim().toLowerCase() !== deleteMember.name.trim().toLowerCase())
              }
              className="h-10 text-xs font-semibold px-4 rounded-[4px] bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {removeMember.isPending
                ? 'Removendo...'
                : deleteMember && (memberStagesMap[deleteMember.id] || []).length > 0
                ? 'Transferir e Remover'
                : 'Remover'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InternalTeam;
