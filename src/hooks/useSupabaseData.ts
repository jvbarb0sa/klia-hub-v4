import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Client, TeamMember, Project, Stage, ChecklistItem, Update, Comment, ProjectDocument, Call, Cost } from '@/types';

interface DbProject {
  id: string;
  name: string;
  client_id: string;
  status: string;
  current_stage_id: string | null;
  start_date: string;
  deadline: string;
  budget: number;
  spent: number;
  description: string;
  address: string | null;
  cep: string | null;
  city: string | null;
  state: string | null;
  neighborhood: string | null;
  latitude: number | null;
  longitude: number | null;
}

interface DbStage {
  id: string;
  project_id: string;
  name: string;
  order: number;
  status: string;
  leader_id: string;
  member_ids: string[];
  start_date: string;
  end_date: string;
  progress: number;
}

interface DbChecklistItem {
  id: string;
  stage_id: string;
  label: string;
  completed: boolean;
  completed_at: string | null;
  order: number;
}

function mapProject(p: DbProject): Project {
  return {
    id: p.id,
    name: p.name,
    clientId: p.client_id,
    status: p.status as Project['status'],
    currentStageId: p.current_stage_id || '',
    startDate: p.start_date,
    deadline: p.deadline,
    budget: Number(p.budget),
    spent: Number(p.spent),
    description: p.description,
    address: p.address || undefined,
    cep: p.cep || undefined,
    city: p.city || undefined,
    state: p.state || undefined,
    neighborhood: p.neighborhood || undefined,
    latitude: p.latitude ?? undefined,
    longitude: p.longitude ?? undefined,
  };
}

function mapStage(s: DbStage, checklist: ChecklistItem[]): Stage {
  return {
    id: s.id,
    projectId: s.project_id,
    name: s.name,
    order: s.order,
    status: s.status as Stage['status'],
    leaderId: s.leader_id,
    memberIds: s.member_ids || [],
    startDate: s.start_date,
    endDate: s.end_date,
    progress: s.progress,
    checklist: checklist.length > 0 ? checklist : undefined,
  };
}

export function useClientsQuery() {
  return useQuery({
    queryKey: ['clients'],
    queryFn: async (): Promise<Client[]> => {
      const { data, error } = await supabase.from('clients').select('*');
      if (error) throw error;
      return (data || []).map((d: any) => ({
        id: d.id,
        name: d.name,
        company: d.company,
        cnpj: d.cnpj ?? undefined,
        email: d.email,
        phone: d.phone ?? undefined,
        logoUrl: d.logo_url ?? undefined,
      }));
    },
  });
}

export function useTeamMembersQuery() {
  return useQuery({
    queryKey: ['team_members'],
    queryFn: async (): Promise<TeamMember[]> => {
      const { data, error } = await supabase.from('team_members').select('*');
      if (error) throw error;
      return (data || []) as TeamMember[];
    },
  });
}

export function useProjectsQuery(clientPortalId?: string | null) {
  return useQuery({
    queryKey: ['projects', clientPortalId ?? 'all'],
    queryFn: async (): Promise<Project[]> => {
      if (clientPortalId) {
        const { data, error } = await supabase.rpc('get_client_portal_projects', { _active_client_id: clientPortalId });
        if (error) throw error;
        return (data || []).map((p: any) => mapProject(p));
      }
      const { data, error } = await supabase.from('projects').select('*');
      if (error) throw error;
      return (data || []).map((p: any) => mapProject(p));
    },
  });
}

export function useStagesQuery(clientPortalId?: string | null) {
  return useQuery({
    queryKey: ['stages', clientPortalId ?? 'all'],
    queryFn: async (): Promise<Stage[]> => {
      const stagesPromise = clientPortalId
        ? supabase.rpc('get_client_portal_stages', { _active_client_id: clientPortalId })
        : supabase.from('stages').select('*').order('order');
      const [stagesRes, checklistRes] = await Promise.all([
        stagesPromise,
        supabase.from('checklist_items').select('*').order('order'),
      ]);
      if (stagesRes.error) throw stagesRes.error;
      if (checklistRes.error) throw checklistRes.error;

      const allowedStageIds = clientPortalId
        ? new Set(((stagesRes.data || []) as any[]).map((s) => s.id))
        : null;

      const checklistByStage: Record<string, ChecklistItem[]> = {};
      for (const item of (checklistRes.data || []) as DbChecklistItem[]) {
        if (allowedStageIds && !allowedStageIds.has(item.stage_id)) continue;
        if (!checklistByStage[item.stage_id]) checklistByStage[item.stage_id] = [];
        checklistByStage[item.stage_id].push({
          id: item.id,
          label: item.label,
          completed: item.completed,
          completedAt: item.completed_at || undefined,
        });
      }

      return (stagesRes.data || []).map((s: any) =>
        mapStage(s, checklistByStage[s.id] || [])
      );
    },
  });
}

export function useUpdatesQuery(clientPortalId?: string | null) {
  return useQuery({
    queryKey: ['updates', clientPortalId ?? 'all'],
    queryFn: async (): Promise<Update[]> => {
      if (clientPortalId) {
        const { data, error } = await supabase.rpc('get_client_portal_updates', { _active_client_id: clientPortalId });
        if (error) throw error;
        return (data || []).map((u: any) => ({
          id: u.id,
          projectId: u.project_id,
          stageId: undefined,
          title: u.title,
          content: '',
          createdAt: u.created_at,
          authorId: '',
          isClientVisible: true,
        }));
      }
      const { data, error } = await supabase.from('updates').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((u: any) => ({
        id: u.id,
        projectId: u.project_id,
        stageId: u.stage_id || undefined,
        title: u.title,
        content: u.content,
        createdAt: u.created_at,
        authorId: u.author_id,
        isClientVisible: u.is_client_visible,
      }));
    },
  });
}

export function useCommentsQuery() {
  return useQuery({
    queryKey: ['comments'],
    queryFn: async (): Promise<Comment[]> => {
      const { data, error } = await supabase.from('comments').select('*').order('created_at');
      if (error) throw error;
      return (data || []).map((c: any) => ({
        id: c.id,
        updateId: c.update_id,
        content: c.content,
        authorId: c.author_id,
        authorName: c.author_name,
        createdAt: c.created_at,
      }));
    },
  });
}

export function useDocumentsQuery(clientPortalId?: string | null) {
  return useQuery({
    queryKey: ['documents', clientPortalId ?? 'all'],
    queryFn: async (): Promise<ProjectDocument[]> => {
      const { data, error } = clientPortalId
        ? await supabase.rpc('get_client_portal_documents', { _active_client_id: clientPortalId })
        : await supabase.from('documents').select('*');
      if (error) throw error;
      return (data || []).map((d: any) => ({
        id: d.id,
        projectId: d.project_id,
        name: d.name,
        type: d.type,
        url: d.url,
        size: d.size || undefined,
        uploadedAt: d.uploaded_at,
        uploadedBy: d.uploaded_by,
      }));
    },
  });
}

export function useCallsQuery(clientPortalId?: string | null) {
  return useQuery({
    queryKey: ['calls', clientPortalId ?? 'all'],
    queryFn: async (): Promise<Call[]> => {
      const { data, error } = clientPortalId
        ? await supabase.rpc('get_client_portal_calls', { _active_client_id: clientPortalId })
        : await supabase.from('calls').select('*');
      if (error) throw error;
      return (data || []).map((c: any) => ({
        id: c.id,
        projectId: c.project_id,
        title: c.title,
        date: c.date,
        duration: c.duration || undefined,
        notes: c.notes || undefined,
        status: c.status,
        attendees: c.attendees || [],
      }));
    },
  });
}

export function useCostsQuery(clientPortalId?: string | null) {
  return useQuery({
    queryKey: ['costs', clientPortalId ?? 'all'],
    queryFn: async (): Promise<Cost[]> => {
      // Client portal: no financial data is exposed by design. Return empty.
      if (clientPortalId) return [];
      const { data, error } = await supabase.from('costs').select('*');
      if (error) throw error;
      return (data || []).map((c: any) => ({
        id: c.id,
        projectId: c.project_id,
        stageId: c.stage_id || undefined,
        description: c.description,
        amount: Number(c.amount),
        category: c.category,
        date: c.date,
        status: c.status,
        vendor: c.vendor || undefined,
        invoice: c.invoice || undefined,
      }));
    },
  });
}

export interface StorePayment {
  id: string;
  projectId: string;
  installmentId: string;
  amount: number;
  date: string;
}

export function usePaymentsQuery(clientPortalId?: string | null) {
  return useQuery({
    queryKey: ['all-payments', clientPortalId ?? 'all'],
    queryFn: async (): Promise<StorePayment[]> => {
      // Client portal: no financial data is exposed by design. Return empty.
      if (clientPortalId) return [];
      const { data, error } = await supabase.from('payments').select('id, project_id, installment_id, amount, date');
      if (error) throw error;
      return (data || []).map((p: any) => ({
        id: p.id,
        projectId: p.project_id,
        installmentId: p.installment_id,
        amount: Number(p.amount),
        date: p.date,
      }));
    },
  });
}
