import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Mail, Briefcase, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TeamMember, StageStatus } from '@/types';

interface Stage {
  id: string;
  name: string;
  status: StageStatus;
  progress: number;
  projectId: string;
}

interface TeamSpotlightDrawerProps {
  member: TeamMember | null;
  stages: Stage[];
  projectNames: Record<string, string>;
  isOnline: boolean;
  open: boolean;
  onClose: () => void;
}

const statusConfig: Record<StageStatus, { label: string; color: string; bg: string }> = {
  pending: { label: 'Pendente', color: 'text-muted-foreground', bg: 'bg-muted' },
  in_progress: { label: 'Em andamento', color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
  completed: { label: 'Concluída', color: 'text-primary', bg: 'bg-primary/10' },
  blocked: { label: 'Bloqueada', color: 'text-destructive', bg: 'bg-destructive/10' },
};

export function TeamSpotlightDrawer({ member, stages, projectNames, isOnline, open, onClose }: TeamSpotlightDrawerProps) {
  if (!member) return null;

  const initials = member.name.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const activeStages = stages.filter(s => s.status === 'in_progress');
  const completedStages = stages.filter(s => s.status === 'completed');
  const avgProgress = activeStages.length > 0
    ? Math.round(activeStages.reduce((a, s) => a + s.progress, 0) / activeStages.length)
    : 0;

  const uniqueProjects = [...new Set(stages.map(s => s.projectId))];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto p-0">
        <DialogHeader className="px-6 pt-6 pb-2">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className={cn(
                "flex items-center justify-center w-16 h-16 rounded-[8px]",
                isOnline ? "bg-emerald-500/8" : "bg-muted"
              )}>
                {member.avatar ? (
                  <img src={member.avatar} alt={member.name} className="w-16 h-16 rounded-[8px] object-cover" />
                ) : (
                  <span className="text-xl font-extrabold font-mono-data text-foreground">{initials}</span>
                )}
              </div>
              {isOnline && (
                <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-[3px] border-background" />
              )}
            </div>
            <div>
              <DialogTitle className="text-lg">{member.name}</DialogTitle>
              <DialogDescription className="text-[13px]">{member.role}</DialogDescription>
              <a href={`mailto:${member.email}`} className="flex items-center gap-1.5 mt-1 text-[12px] text-muted-foreground hover:text-foreground transition-colors" style={{ textDecoration: 'none' }}>
                <Mail className="h-3 w-3" />{member.email}
              </a>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-6 space-y-5">
          {/* KPI Row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-muted/50 rounded-[6px] p-3 text-center">
              <p className="text-xl font-bold font-mono-data text-foreground">{stages.length}</p>
              <p className="text-[10px] text-muted-foreground font-medium">Etapas total</p>
            </div>
            <div className="bg-emerald-500/5 rounded-[6px] p-3 text-center">
              <p className="text-xl font-bold font-mono-data text-emerald-600">{activeStages.length}</p>
              <p className="text-[10px] text-muted-foreground font-medium">Ativas</p>
            </div>
            <div className="bg-primary/5 rounded-[6px] p-3 text-center">
              <p className="text-xl font-bold font-mono-data text-primary">{completedStages.length}</p>
              <p className="text-[10px] text-muted-foreground font-medium">Concluídas</p>
            </div>
          </div>

          {/* Overall workload */}
          {activeStages.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="h-3 w-3" /> Progresso médio
                </span>
                <span className="text-[13px] font-bold font-mono-data text-foreground">{avgProgress}%</span>
              </div>
              <Progress value={avgProgress} className="h-2" />
            </div>
          )}

          {/* Projects */}
          {uniqueProjects.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Briefcase className="h-3 w-3" /> Projetos ({uniqueProjects.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {uniqueProjects.map(pid => (
                  <Badge key={pid} variant="secondary" className="text-[10px]">
                    {projectNames[pid] || pid}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Stage list */}
          {stages.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Detalhamento de etapas
              </p>
              <div className="space-y-2">
                {stages.map(s => {
                  const cfg = statusConfig[s.status];
                  return (
                    <div key={s.id} className="flex items-center gap-3 p-2.5 rounded-[6px] bg-muted/30 border border-border">
                      <div className={cn("w-2 h-2 rounded-full shrink-0", `${cfg.bg.replace('/10', '')} ${cfg.color.includes('emerald') ? 'bg-emerald-500' : cfg.color.includes('destructive') ? 'bg-destructive' : cfg.color.includes('primary') ? 'bg-primary' : 'bg-muted-foreground/40'}`)} />
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-foreground truncate">{s.name}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{projectNames[s.projectId] || ''}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={cn("text-[10px] font-semibold", cfg.color)}>{cfg.label}</span>
                        {s.status === 'in_progress' && (
                          <p className="text-[10px] font-mono-data text-muted-foreground">{s.progress}%</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {stages.length === 0 && (
            <div className="text-center py-8">
              <Briefcase className="h-6 w-6 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Nenhuma etapa atribuída</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
