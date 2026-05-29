import { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { getStoreStages, useProjectStore } from '@/stores/projectStore';
import { useTeamStore } from '@/stores/teamStore';
import { useAddTeamMember, useUpdateTeamMember, useDeleteTeamMember } from '@/hooks/useSupabaseMutations';
import { usePresence } from '@/hooks/usePresence';
import { useAuth } from '@/components/AuthProvider';
import { EmptyState } from '@/components/EmptyState';
import { TeamMemberCard } from '@/components/team/TeamMemberCard';
import { TeamSpotlightDialog } from '@/components/team/TeamSpotlightDialog';
import { TeamWorkloadChart } from '@/components/team/TeamWorkloadChart';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import type { TeamMember } from '@/types';
import { Plus, Search, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const OVERLOAD_THRESHOLD = 4;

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

  const [editMember, setEditMember] = useState<TeamMember | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editEmail, setEditEmail] = useState('');

  const [deleteMember, setDeleteMember] = useState<TeamMember | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [spotlightMember, setSpotlightMember] = useState<TeamMember | null>(null);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string | null>(null);

  const addMember = useAddTeamMember();
  const updateMember = useUpdateTeamMember();
  const removeMember = useDeleteTeamMember();

  const handleSubmit = () => {
    if (!name.trim() || !role.trim() || !email.trim()) return;
    addMember.mutate(
      { name: name.trim(), role: role.trim(), email: email.trim() },
      { onSuccess: () => { setName(''); setRole(''); setEmail(''); setOpen(false); } }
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
    if (!deleteMember || deleteConfirmText.trim() !== deleteMember.name) return;
    removeMember.mutate(deleteMember.id);
    setDeleteMember(null);
    setDeleteConfirmText('');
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
    <div className="p-5 md:p-7 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="flex items-end justify-between border-b border-border pb-3"
      >
        <div>
          <h1 className="text-[15px] font-semibold text-foreground tracking-tight">Equipe</h1>
          <p className="text-[12px] text-muted-foreground mt-0.5 font-mono-data">
            <span className="tabular-nums text-foreground">{teamMembers.length}</span> total
            <span className="text-muted-foreground/60"> · </span>
            <span className="tabular-nums text-foreground">{activeCount}</span> ativos
            {overloadedCount > 0 && (
              <>
                <span className="text-muted-foreground/60"> · </span>
                <span className="tabular-nums text-status-warning">{overloadedCount}</span> sobrecarga
              </>
            )}
            {idleCount > 0 && (
              <>
                <span className="text-muted-foreground/60"> · </span>
                <span className="tabular-nums text-muted-foreground">{idleCount}</span> ociosos
              </>
            )}
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)} className="h-8 gap-1.5">
          <Plus className="h-3.5 w-3.5" /> Novo membro
        </Button>
      </motion.div>

      {teamMembers.length > 0 && (
        <>
          {/* Workload Distribution Chart */}
          <TeamWorkloadChart members={teamMembers} stages={stages} overloadThreshold={OVERLOAD_THRESHOLD} />

          {/* Search + Role Filters */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.12 }}
            className="flex flex-col sm:flex-row items-start sm:items-center gap-3"
          >
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
              <Input
                placeholder="Buscar por nome, cargo ou e-mail…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-8 text-[13px]"
              />
            </div>
            {uniqueRoles.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setRoleFilter(null)}
                  className={cn(
                    "h-7 px-2.5 rounded-[6px] text-[11px] font-medium transition-colors border",
                    !roleFilter ? "bg-foreground text-background border-foreground" : "bg-card text-muted-foreground border-border hover:bg-accent"
                  )}
                >
                  Todos
                </button>
                {uniqueRoles.map(r => (
                  <button
                    key={r}
                    onClick={() => setRoleFilter(roleFilter === r ? null : r)}
                    className={cn(
                      "h-7 px-2.5 rounded-[6px] text-[11px] font-medium transition-colors border truncate max-w-[140px]",
                      roleFilter === r ? "bg-foreground text-background border-foreground" : "bg-card text-muted-foreground border-border hover:bg-accent"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Workload Balance Alert */}
          {overloadedCount > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.16 }}
              className="flex items-center gap-2 px-3 py-2 rounded-[6px] border border-status-warning/30 bg-status-warning/5"
            >
              <p className="text-[12px] text-status-warning font-mono-data">
                <span className="tabular-nums">{overloadedCount}</span> membro{overloadedCount > 1 ? 's' : ''} com carga ≥{OVERLOAD_THRESHOLD} etapas ativas — redistribuir tarefas.
              </p>
            </motion.div>
          )}

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredMembers.map((member, i) => (
              <TeamMemberCard
                key={member.id}
                member={member}
                stages={memberStagesMap[member.id] || []}
                projectNames={projectNames}
                isOnline={onlineUsers.has(member.id)}
                index={i}
                onEdit={openEdit}
                onDelete={setDeleteMember}
                onSpotlight={setSpotlightMember}
              />
            ))}
          </div>

          {filteredMembers.length === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border border-dashed border-border rounded-[6px] flex flex-col items-center justify-center py-12 text-center">
              <Search className="h-5 w-5 text-muted-foreground/30 mb-2" />
              <p className="text-sm text-muted-foreground">Nenhum profissional corresponde à busca.</p>
            </motion.div>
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Novo Membro da Equipe</DialogTitle>
            <DialogDescription>Preencha os dados do novo integrante.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label>Nome</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome completo" /></div>
            <div className="space-y-2"><Label>Cargo</Label><Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Ex: Engenheiro Civil" /></div>
            <div className="space-y-2"><Label>E-mail</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@empresa.com" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={!name.trim() || !role.trim() || !email.trim()}>Adicionar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editMember} onOpenChange={(v) => !v && setEditMember(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Membro</DialogTitle>
            <DialogDescription>Atualize os dados do integrante.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label>Nome</Label><Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Nome completo" /></div>
            <div className="space-y-2"><Label>Cargo</Label><Input value={editRole} onChange={(e) => setEditRole(e.target.value)} placeholder="Ex: Engenheiro Civil" /></div>
            <div className="space-y-2"><Label>E-mail</Label><Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="email@empresa.com" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditMember(null)}>Cancelar</Button>
            <Button onClick={handleEdit} disabled={!editName.trim() || !editRole.trim() || !editEmail.trim()}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation — exige digitar o nome */}
      <Dialog
        open={!!deleteMember}
        onOpenChange={(v) => {
          if (!v) {
            setDeleteMember(null);
            setDeleteConfirmText('');
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remover membro</DialogTitle>
            <DialogDescription>
              Esta ação é permanente. {deleteMember?.name} será removido da equipe e desvinculado das etapas.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label className="text-[12px] text-muted-foreground">
              Digite <span className="font-mono-data text-foreground">{deleteMember?.name}</span> para confirmar
            </Label>
            <Input
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={deleteMember?.name}
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteMember(null);
                setDeleteConfirmText('');
              }}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleDelete}
              disabled={deleteConfirmText.trim() !== deleteMember?.name}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remover
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InternalTeam;
