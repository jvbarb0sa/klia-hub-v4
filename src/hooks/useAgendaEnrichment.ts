import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  useProjectsQuery,
  useStagesQuery,
  useTeamMembersQuery,
} from '@/hooks/useSupabaseData';
import {
  CalendarEvent,
  EventEnrichment,
  deriveStatusLabel,
  derivePriority,
} from '@/components/agenda/types';

interface InstallmentLite {
  id: string;
  projectId: string;
  description: string;
  dueDate: string;
}

function useInstallmentsLite() {
  return useQuery({
    queryKey: ['installments-lite-agenda'],
    queryFn: async (): Promise<InstallmentLite[]> => {
      const { data, error } = await supabase
        .from('installments')
        .select('id, project_id, description, due_date')
        .is('deleted_at', null);
      if (error) throw error;
      return (data || []).map((r: any) => ({
        id: r.id,
        projectId: r.project_id,
        description: r.description,
        dueDate: r.due_date,
      }));
    },
    staleTime: 60_000,
  });
}

/**
 * Decora eventos com `enrichment` (Projeto · Responsável · Status · Prioridade).
 * Puramente client-side. Não altera RPC, RLS, nem o shape persistido.
 */
export function useAgendaEnrichment(events: CalendarEvent[]): CalendarEvent[] {
  const { data: projects = [] } = useProjectsQuery();
  const { data: stages = [] } = useStagesQuery();
  const { data: team = [] } = useTeamMembersQuery();
  const { data: installments = [] } = useInstallmentsLite();

  const projectById = useMemo(() => {
    const m = new Map<string, { name: string; currentStageId?: string }>();
    projects.forEach((p) => m.set(p.id, { name: p.name, currentStageId: p.currentStageId }));
    return m;
  }, [projects]);

  const stageById = useMemo(() => {
    const m = new Map<string, { name: string; projectId: string; leaderId?: string }>();
    stages.forEach((s) => m.set(s.id, { name: s.name, projectId: s.projectId, leaderId: s.leaderId }));
    return m;
  }, [stages]);

  const teamById = useMemo(() => {
    const m = new Map<string, string>();
    team.forEach((t) => m.set(t.id, t.name));
    return m;
  }, [team]);

  const installmentById = useMemo(() => {
    const m = new Map<string, InstallmentLite>();
    installments.forEach((i) => m.set(i.id, i));
    return m;
  }, [installments]);

  return useMemo(() => {
    return events.map((ev) => {
      const enrichment: EventEnrichment = {
        statusLabel: deriveStatusLabel(ev),
        priority: derivePriority(ev),
      };

      const rel = ev.relatedEntity;
      if (rel) {
        if (rel.type === 'project') {
          const p = projectById.get(rel.id);
          if (p) {
            enrichment.projectName = p.name;
            const stg = p.currentStageId ? stageById.get(p.currentStageId) : undefined;
            if (stg?.leaderId) enrichment.ownerName = teamById.get(stg.leaderId);
          }
        } else if (rel.type === 'stage') {
          const s = stageById.get(rel.id);
          if (s) {
            enrichment.projectName = projectById.get(s.projectId)?.name;
            if (s.leaderId) enrichment.ownerName = teamById.get(s.leaderId);
          }
        } else if (rel.type === 'installment') {
          const inst = installmentById.get(rel.id);
          if (inst) {
            const p = projectById.get(inst.projectId);
            enrichment.projectName = p?.name;
            const stg = p?.currentStageId ? stageById.get(p.currentStageId) : undefined;
            if (stg?.leaderId) enrichment.ownerName = teamById.get(stg.leaderId);
          }
        }
      }

      // Fallback de owner: 1º attendee aceito.
      if (!enrichment.ownerName && ev.attendees?.length) {
        const accepted = ev.attendees.find((a) => a.status === 'accepted') || ev.attendees[0];
        enrichment.ownerName = accepted?.name;
      }

      return { ...ev, enrichment };
    });
  }, [events, projectById, stageById, teamById, installmentById]);
}