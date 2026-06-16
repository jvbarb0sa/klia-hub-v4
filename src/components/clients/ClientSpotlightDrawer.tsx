import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { ClientAvatar } from '@/components/clients/ClientAvatar';
import { Building2, Mail, Phone, HardHat, DollarSign, MessageSquare, CalendarPlus, CheckCircle2, FileText, UserPlus, Loader2, TrendingUp, Receipt, AlertTriangle, Clock3, CircleDot } from 'lucide-react';
import type { Client, Project } from '@/types';
import { formatCurrency } from '@/lib/utils';
import type { ClientRevenueMetrics } from '@/lib/clientRevenue';
import type { ClientRelationshipPulse } from '@/lib/clientRelationship';

interface ClientSpotlightDrawerProps {
  client: Client | null;
  projects: Project[];
  open: boolean;
  onClose: () => void;
  onMessage?: () => void;
  onSchedule?: () => void;
  onApproval?: () => void;
  onReport?: () => void;
  onInvite?: () => void;
  isGeneratingReport?: boolean;
  revenueMetrics?: ClientRevenueMetrics;
  relationshipPulse?: ClientRelationshipPulse;
}

const statusLabel: Record<string, string> = {
  active: 'Ativo', cooling: 'Esfriando', risk: 'Em risco', lost: 'Perdido', completed: 'Concluído', paused: 'Pausado',
};
const statusColor: Record<string, string> = {
  active: 'text-emerald-600 bg-emerald-500/10',
  cooling: 'text-amber-600 bg-amber-500/10',
  risk: 'text-destructive bg-destructive/10',
  lost: 'text-muted-foreground bg-muted',
  completed: 'text-primary bg-primary/10',
  paused: 'text-muted-foreground bg-muted',
};

const signalConfig = {
  update: { label: 'Atualização', icon: MessageSquare },
  document: { label: 'Documento', icon: FileText },
  call: { label: 'Chamada', icon: Phone },
  approval: { label: 'Aprovação', icon: CheckCircle2 },
} as const;

export function ClientSpotlightDrawer({ client, projects, open, onClose, onMessage, onSchedule, onApproval, onReport, onInvite, isGeneratingReport, revenueMetrics, relationshipPulse }: ClientSpotlightDrawerProps) {
  if (!client) return null;

  const clientProjects = projects.filter(p => p.clientId === client.id);
  const totalBudget = clientProjects.reduce((a, p) => a + p.budget, 0);
  const totalSpent = clientProjects.reduce((a, p) => a + p.spent, 0);
  const pctSpent = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
  const activeCount = clientProjects.filter(p => p.status === 'active').length;
  const riskCount = clientProjects.filter(p => p.status === 'risk').length;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader className="pb-2">
          <div className="flex items-center gap-4">
            <ClientAvatar company={client.company} logoUrl={client.logoUrl} className="h-14 w-14 text-lg" />
            <div>
              <DialogTitle className="text-lg">{client.company}</DialogTitle>
              <DialogDescription className="text-[13px]">{client.name}</DialogDescription>
              <div className="flex items-center gap-3 mt-1 text-[12px] text-muted-foreground">
                <a href={`mailto:${client.email}`} className="flex items-center gap-1 hover:text-foreground transition-colors" style={{ textDecoration: 'none' }}>
                  <Mail className="h-3 w-3" />{client.email}
                </a>
                {client.phone && (
                  <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{client.phone}</span>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid grid-cols-5 gap-2">
            <Button variant="outline" size="icon" title="Enviar mensagem" onClick={onMessage}><MessageSquare className="h-4 w-4" /></Button>
            <Button variant="outline" size="icon" title="Agendar reunião" onClick={onSchedule}><CalendarPlus className="h-4 w-4" /></Button>
            <Button variant="outline" size="icon" title="Solicitar aprovação" onClick={onApproval} disabled={clientProjects.length === 0}><CheckCircle2 className="h-4 w-4" /></Button>
            <Button variant="outline" size="icon" title="Gerar relatório" onClick={onReport} disabled={clientProjects.length === 0 || isGeneratingReport}>
              {isGeneratingReport ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            </Button>
            <Button variant="outline" size="icon" title="Convidar usuário" onClick={onInvite}><UserPlus className="h-4 w-4" /></Button>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-muted/50 rounded-[6px] p-3 text-center">
              <p className="text-xl font-bold font-mono-data text-foreground">{clientProjects.length}</p>
              <p className="text-[10px] text-muted-foreground font-medium">Projetos</p>
            </div>
            <div className="bg-emerald-500/5 rounded-[6px] p-3 text-center">
              <p className="text-xl font-bold font-mono-data text-emerald-600">{activeCount}</p>
              <p className="text-[10px] text-muted-foreground font-medium">Ativos</p>
            </div>
            <div className={`rounded-[6px] p-3 text-center ${riskCount > 0 ? 'bg-destructive/5' : 'bg-muted/50'}`}>
              <p className={`text-xl font-bold font-mono-data ${riskCount > 0 ? 'text-destructive' : 'text-foreground'}`}>{riskCount}</p>
              <p className="text-[10px] text-muted-foreground font-medium">Em risco</p>
            </div>
          </div>

          {/* Financial summary */}
          {totalBudget > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="h-3 w-3" /> Financeiro
                </span>
                <span className="text-[13px] font-bold font-mono-data text-foreground">{pctSpent}% utilizado</span>
              </div>
              <Progress value={pctSpent} className="h-2" />
              <div className="flex justify-between mt-1.5 text-[11px] text-muted-foreground font-mono-data">
                <span>R$ {totalSpent.toLocaleString('pt-BR')}</span>
                <span>R$ {totalBudget.toLocaleString('pt-BR')}</span>
              </div>
            </div>
          )}


          {revenueMetrics && revenueMetrics.contractValue > 0 && (
            <div className="rounded-[6px] border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="h-3 w-3" /> Receita &amp; LTV
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground font-mono-data">
                  {revenueMetrics.receivedPct}% recebido
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-[6px] bg-muted/40 p-3">
                  <p className="text-[10px] text-muted-foreground font-medium flex items-center gap-1"><Receipt className="h-3 w-3" /> Recebido</p>
                  <p className="text-[15px] font-bold text-foreground font-mono-data mt-1">{formatCurrency(revenueMetrics.received)}</p>
                </div>
                <div className="rounded-[6px] bg-muted/40 p-3">
                  <p className="text-[10px] text-muted-foreground font-medium">A receber</p>
                  <p className="text-[15px] font-bold text-foreground font-mono-data mt-1">{formatCurrency(revenueMetrics.pending)}</p>
                </div>
                <div className="rounded-[6px] bg-muted/40 p-3">
                  <p className="text-[10px] text-muted-foreground font-medium">Ticket médio</p>
                  <p className="text-[15px] font-bold text-foreground font-mono-data mt-1">{formatCurrency(revenueMetrics.avgTicket)}</p>
                </div>
                <div className="rounded-[6px] bg-muted/40 p-3">
                  <p className="text-[10px] text-muted-foreground font-medium">LTV operacional</p>
                  <p className="text-[15px] font-bold text-foreground font-mono-data mt-1">{formatCurrency(revenueMetrics.ltv)}</p>
                </div>
              </div>
              {revenueMetrics.overdueCount > 0 && (
                <div className="flex items-center gap-2 rounded-[6px] border border-destructive/20 bg-destructive/5 px-3 py-2">
                  <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                  <span className="text-[11px] font-semibold text-destructive">
                    {revenueMetrics.overdueCount} parcela{revenueMetrics.overdueCount > 1 ? 's' : ''} vencida{revenueMetrics.overdueCount > 1 ? 's' : ''} · {formatCurrency(revenueMetrics.overdueAmount)}
                  </span>
                </div>
              )}
            </div>
          )}

          {relationshipPulse && (
            <div className="rounded-[6px] border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="h-3 w-3" /> Relacionamento
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground font-mono-data">{relationshipPulse.lastTouchLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-[6px] bg-muted/40 p-3">
                  <p className="text-[10px] text-muted-foreground font-medium">Aprovações</p>
                  <p className="text-[15px] font-bold text-foreground font-mono-data mt-1">{relationshipPulse.pendingApprovals}</p>
                </div>
                <div className="rounded-[6px] bg-muted/40 p-3">
                  <p className="text-[10px] text-muted-foreground font-medium">Reuniões</p>
                  <p className="text-[15px] font-bold text-foreground font-mono-data mt-1">{relationshipPulse.upcomingCalls}</p>
                </div>
                <div className="rounded-[6px] bg-muted/40 p-3">
                  <p className="text-[10px] text-muted-foreground font-medium">Ação</p>
                  <p className="text-[12px] font-bold text-foreground mt-1 leading-tight">{relationshipPulse.nextActionLabel}</p>
                </div>
              </div>
              {relationshipPulse.recentSignals.length > 0 && (
                <div className="space-y-1.5">
                  {relationshipPulse.recentSignals.map((signal) => (
                    <div key={`${signal.kind}-${signal.id}`} className="flex items-center justify-between gap-3 rounded-[6px] bg-muted/30 px-3 py-2">
                      <span className="text-[11px] font-medium text-foreground truncate">{signal.title}</span>
                      <span className="text-[10px] text-muted-foreground font-mono-data shrink-0">{new Date(signal.createdAt).toLocaleDateString('pt-BR')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {relationshipPulse && relationshipPulse.timelineSignals.length > 0 && (
            <div className="rounded-[6px] border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Clock3 className="h-3 w-3" /> Atualizações
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground font-mono-data">
                  {relationshipPulse.timelineSignals.length} eventos
                </span>
              </div>
              <div className="relative space-y-3 before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-px before:bg-border">
                {relationshipPulse.timelineSignals.map((signal) => {
                  const config = signalConfig[signal.kind];
                  const Icon = config.icon;
                  return (
                    <div key={`${signal.kind}-${signal.id}`} className="relative flex gap-3">
                      <span className="relative z-base flex h-10 w-10 sm:h-10 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-[6px] border border-border bg-background text-muted-foreground">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1 rounded-[6px] bg-muted/30 px-3 py-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[12px] font-semibold text-foreground truncate">{signal.title}</p>
                            <p className="text-[10px] text-muted-foreground font-medium flex items-center gap-1 mt-0.5">
                              <CircleDot className="h-2.5 w-2.5" /> {config.label}
                            </p>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono-data shrink-0">
                            {new Date(signal.createdAt).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Project list */}
          {clientProjects.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <HardHat className="h-3 w-3" /> Projetos ({clientProjects.length})
              </p>
              <div className="space-y-2">
                {clientProjects.map(p => {
                  const budgetPct = p.budget > 0 ? Math.round((p.spent / p.budget) * 100) : 0;
                  const sc = statusColor[p.status] || '';
                  return (
                    <div key={p.id} className="flex items-center gap-3 p-3 rounded-[6px] bg-muted/30 border border-border">
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-foreground truncate">{p.name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${sc}`}>
                            {statusLabel[p.status] || p.status}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground font-mono-data">
                            R$ {p.budget.toLocaleString('pt-BR')}
                          </span>
                        </div>
                      </div>
                      <div className="w-16 text-right">
                        <p className="text-[11px] font-bold font-mono-data text-foreground">{budgetPct}%</p>
                        <div className="h-1 w-full bg-muted rounded-full overflow-hidden mt-1">
                          <div
                            className={`h-full rounded-full ${budgetPct > 100 ? 'bg-destructive' : 'bg-emerald-500'}`}
                            style={{ width: `${Math.min(budgetPct, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {clientProjects.length === 0 && (
            <div className="text-center py-8">
              <Building2 className="h-6 w-6 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Nenhum projeto vinculado</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
