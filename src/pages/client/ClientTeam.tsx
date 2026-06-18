import { motion } from 'framer-motion';
import { getStoreProjects, getStoreStages } from '@/stores/projectStore';
import { useTeamStore } from '@/stores/teamStore';
import { usePresence } from '@/hooks/usePresence';
import { useAuth } from '@/components/AuthProvider';
import { StatusBadge } from '@/components/StatusBadge';
import { LoadingState } from '@/components/loading/LoadingState';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/EmptyState';
import { cn } from '@/lib/utils';
import { useState, useMemo, useEffect } from 'react';
import { Briefcase, Mail, Search } from 'lucide-react';

const container = {
  animate: { transition: { staggerChildren: 0.02 } },
};
const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

const ClientTeam = () => {
  const { members } = useTeamStore();
  const { user } = useAuth();
  const onlineUsers = usePresence(user?.id);
  const projects = getStoreProjects();
  const stages = getStoreStages();
  const [search, setSearch] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 120);
    return () => clearTimeout(t);
  }, []);

  const clientProjectIds = projects.map(p => p.id);
  const clientStages = stages.filter(s => clientProjectIds.includes(s.projectId));

  const activeStages = clientStages.filter(s => s.status === 'in_progress');
  const activeLeaderIds = new Set(activeStages.map(s => s.leaderId));

  const involvedMemberIds = new Set<string>();
  clientStages.forEach(s => {
    involvedMemberIds.add(s.leaderId);
    s.memberIds.forEach(id => involvedMemberIds.add(id));
  });

  const clientTeam = members.filter(m => involvedMemberIds.has(m.id));
  const onlineCount = clientTeam.filter(m => onlineUsers.has(m.id)).length;

  const { activeMembers, otherMembers } = useMemo(() => {
    const q = search.toLowerCase();
    const matchSearch = (m: any) => !search.trim() || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q);
    return {
      activeMembers: clientTeam.filter(m => activeLeaderIds.has(m.id)).filter(matchSearch),
      otherMembers: clientTeam.filter(m => !activeLeaderIds.has(m.id)).filter(matchSearch),
    };
  }, [clientTeam, activeLeaderIds, search]);

  if (!ready) return <LoadingState variant="cards" audience="client" />;

  return (
    <div className="flex-1 flex flex-col w-full h-full overflow-hidden bg-background">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <motion.div {...fadeUp} className="flex items-end justify-between">
          <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Equipe técnica</h1>
          <p className="text-[12px] text-muted-foreground mt-0.5">Profissionais responsáveis pelas suas obras</p>
        </div>
        <div className="text-[12px] text-muted-foreground">
          <span className="tabular-nums text-foreground">{clientTeam.length}</span> profissionais
          {onlineCount > 0 && (
            <>
              <span className="text-muted-foreground/60"> · </span>
              <span className="tabular-nums text-status-success">{onlineCount}</span> online
            </>
          )}
        </div>
        </motion.div>
      </div>

      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto px-5 md:px-7 py-5 gap-6 pb-24 md:pb-8">
        <motion.div variants={container} initial="initial" animate="animate" className="space-y-6">
          {/* Search */}
        {clientTeam.length > 0 && (
          <motion.div variants={fadeUp}>
            <div className="relative w-full md:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Buscar profissional…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-10 sm:h-8 text-[13px] bg-card border-border placeholder:text-muted-foreground"
              />
            </div>
          </motion.div>
        )}

        {activeMembers.length > 0 && (
          <motion.section variants={fadeUp}>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground mb-2">
              Ativos na obra <span className="tabular-nums text-status-success">· {activeMembers.length}</span>
            </p>
            <motion.div variants={container} initial="initial" animate="animate" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeMembers.map(member => (
                <motion.div key={member.id} variants={fadeUp}>
                  <TeamCard member={member} stages={clientStages} projects={projects} isActive isOnline={onlineUsers.has(member.id)} />
                </motion.div>
              ))}
            </motion.div>
          </motion.section>
        )}

        {otherMembers.length > 0 && (
          <motion.section variants={fadeUp}>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground mb-2">
              Demais profissionais <span className="tabular-nums">· {otherMembers.length}</span>
            </p>
            <motion.div variants={container} initial="initial" animate="animate" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {otherMembers.map(member => (
                <motion.div key={member.id} variants={fadeUp}>
                  <TeamCard member={member} stages={clientStages} projects={projects} isActive={false} isOnline={onlineUsers.has(member.id)} />
                </motion.div>
              ))}
            </motion.div>
          </motion.section>
        )}

        {clientTeam.length === 0 && (
          <motion.div variants={fadeUp}>
            <EmptyState 
              icon={Briefcase}
              title="Nenhum profissional atribuído"
              description="A equipe técnica do seu projeto aparecerá aqui assim que os profissionais forem alocados."
            />
          </motion.div>
        )}

        {activeMembers.length === 0 && otherMembers.length === 0 && clientTeam.length > 0 && (
          <motion.div variants={fadeUp}>
            <EmptyState 
              icon={Search}
              title="Nenhum resultado encontrado"
              description="Não encontramos nenhum profissional correspondente à sua busca."
            />
          </motion.div>
        )}
        </motion.div>
      </div>
    </div>
  );
};

function TeamCard({ member, stages, projects, isActive, isOnline }: {
  member: any;
  stages: any[];
  projects: any[];
  isActive: boolean;
  isOnline: boolean;
}) {
  const memberStages = stages.filter(s => s.leaderId === member.id || s.memberIds.includes(member.id));
  const activeStage = memberStages.find(s => s.status === 'in_progress');
  const activeProject = activeStage ? projects.find((p: any) => p.id === activeStage.projectId) : null;

  return (
    <div className="bg-card/50 backdrop-blur-sm border border-border/60 hover:border-border hover:bg-card/80 transition-all duration-300 group relative flex flex-col rounded-[16px] p-5 overflow-hidden shadow-sm hover:shadow-md">
      {/* Spotlight Glow Effect on Hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

      <div className="flex items-start gap-4 mb-4 relative z-10">
        <div className="relative shrink-0">
          <div className={cn(
            "flex items-center justify-center w-12 h-12 rounded-full text-[14px] font-semibold tracking-tight transition-transform duration-300 group-hover:scale-105 border",
            isActive ? "bg-status-success/10 text-status-success border-status-success/20" : "bg-muted text-foreground border-border/50"
          )}>
            {member.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
          </div>
          {isOnline && (
            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-status-success border-[2.5px] border-card shadow-sm" />
          )}
        </div>

        <div className="flex-1 min-w-0 pt-0.5">
          <p className="truncate text-foreground text-[14px] font-semibold tracking-tight">{member.name}</p>
          <p className="truncate text-muted-foreground text-[12px] mt-0.5">{member.role}</p>
          {isActive && activeStage && activeProject && (
            <p className="truncate text-status-success text-[11px] font-medium mt-1.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success/60" />
              {activeProject.name} · {activeStage.name}
            </p>
          )}
        </div>
      </div>

      {memberStages.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-4 relative z-10">
          {memberStages.slice(0, 3).map(stage => (
            <StatusBadge key={stage.id} status={stage.status} className="text-[10px] rounded-[6px] px-2 py-0.5 bg-background/50 backdrop-blur-md" />
          ))}
          {memberStages.length > 3 && (
            <span className="text-muted-foreground text-[11px] font-medium tabular-nums ml-1">
              +{memberStages.length - 3}
            </span>
          )}
        </div>
      )}

      <div className="mt-auto pt-4 border-t border-border/50 relative z-10 flex gap-2">
        <a
          href={`mailto:${member.email}`}
          className="flex-1 flex items-center justify-center gap-2 bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-all duration-200 h-9 rounded-[10px]"
        >
          <Mail className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-[12px] font-medium">E-mail</span>
        </a>
      </div>
    </div>
  );
}

export default ClientTeam;
