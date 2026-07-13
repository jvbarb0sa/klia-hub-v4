import { useMemo } from 'react';
import { MessageCircle, Mail, Phone } from 'lucide-react';
import { useTeamStore } from '@/stores/teamStore';
import { getProjectStages } from '@/stores/projectStore';
import { UserAvatar } from '@/components/UserAvatar';
import type { Project, TeamMember } from '@/types';

/* ──────────────────────────────────────────────────────────────
 * Selo de confiança humano — pé do dashboard cliente.
 * "A pessoa que está cuidando da sua obra hoje."
 * Reduz ansiedade #1 (esquecimento) e #4 (não sei com quem falar).
 * ────────────────────────────────────────────────────────────── */

function pickLeader(project: Project, members: TeamMember[]): TeamMember | null {
  const stages = getProjectStages(project.id);
  const inProgress = stages.find(s => s.status === 'in_progress');
  const candidateId =
    inProgress?.leaderId ??
    stages.find(s => s.leaderId)?.leaderId ??
    null;
  if (!candidateId) return null;
  return members.find(m => m.id === candidateId) ?? null;
}

function onlyDigits(s: string) {
  return s.replace(/\D+/g, '');
}

interface Props { project: Project }

export function DashboardResponsibleCard({ project }: Props) {
  const { members } = useTeamStore();
  const leader = useMemo(() => pickLeader(project, members), [project, members]);

  if (!leader) return null;

  const phoneDigits = leader.phone ? onlyDigits(leader.phone) : '';
  const hasWhatsApp = phoneDigits.length >= 10;
  const waHref = hasWhatsApp
    ? `https://wa.me/${phoneDigits.startsWith('55') ? phoneDigits : `55${phoneDigits}`}`
    : null;
  const telHref = phoneDigits ? `tel:+${phoneDigits.startsWith('55') ? phoneDigits : `55${phoneDigits}`}` : null;
  const mailHref = leader.email ? `mailto:${leader.email}` : null;

  return (
    <section className="w-full overflow-hidden rounded-[6px] bg-card ring-1 ring-border/50">
      <div className="flex flex-col gap-4 px-6 py-5 md:flex-row md:items-center md:justify-between">
        {/* Identidade humana */}
        <div className="flex items-center gap-4 min-w-0">
          <UserAvatar
            avatarUrl={leader.avatar ?? null}
            name={leader.name}
            className="h-12 w-12 shrink-0 rounded-full"
            initialsClassName="t-body font-semibold"
          />
          <div className="min-w-0">
            <p className="t-micro text-muted-foreground">
              Responsável pela sua obra
            </p>
            <p className="t-body-lg font-semibold text-foreground truncate">
              {leader.name}
            </p>
            <p className="t-caption text-muted-foreground truncate">
              {leader.role}
            </p>
          </div>
        </div>

        {/* CTAs — WhatsApp como primário */}
        <div className="flex shrink-0 items-center gap-2">
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-foreground px-3 py-2 t-caption font-semibold text-background transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Falar no WhatsApp
            </a>
          )}
          {telHref && !waHref && (
            <a
              href={telHref}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-foreground px-3 py-2 t-caption font-semibold text-background transition-opacity hover:opacity-90"
            >
              <Phone className="h-3.5 w-3.5" />
              Ligar
            </a>
          )}
          {mailHref && (
            <a
              href={mailHref}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-background px-3 py-2 t-caption font-medium text-foreground transition-colors hover:bg-accent"
            >
              <Mail className="h-3.5 w-3.5" />
              E-mail
            </a>
          )}
        </div>
      </div>
    </section>
  );
}