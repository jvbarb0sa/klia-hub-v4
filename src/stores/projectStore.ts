import { useSyncExternalStore } from 'react';
import type { Project, Call, Comment, ProjectDocument, Stage, Cost, Update, TimelineEntry } from '@/types';
import type { StorePayment } from '@/hooks/useSupabaseData';

// Mutable state
let projects: Project[] = [];
let stages: Stage[] = [];
let calls: Call[] = [];
let comments: Comment[] = [];
let documents: ProjectDocument[] = [];
let updates: Update[] = [];
let costs: Cost[] = [];
let payments: StorePayment[] = [];
const listeners: Set<() => void> = new Set();
let version = 0;
let loading = true;


function emit() {
  version++;
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function getSnapshot() {
  return version;
}

// Hydration from DB
function dedup<T extends { id: string }>(arr: T[]): T[] {
  return Array.from(new Map(arr.map(i => [i.id, i])).values());
}
export function hydrateProjects(data: Project[]) { projects = dedup(data); loading = false; emit(); }
export function hydrateStages(data: Stage[]) { stages = dedup(data); emit(); }
export function hydrateCalls(data: Call[]) { calls = dedup(data); emit(); }
export function hydrateComments(data: Comment[]) { comments = dedup(data); emit(); }
export function hydrateDocuments(data: ProjectDocument[]) { documents = dedup(data); emit(); }
export function hydrateUpdates(data: Update[]) { updates = dedup(data); emit(); }
export function hydrateCosts(data: Cost[]) { costs = dedup(data); emit(); }
export function hydratePayments(data: StorePayment[]) { payments = dedup(data); emit(); }

export function clearProjectStore() {
  projects = [];
  stages = [];
  calls = [];
  comments = [];
  documents = [];
  updates = [];
  costs = [];
  payments = [];
  loading = true;
  emit();
}


// Hook: call to subscribe to changes
export function useProjectStore() {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { projects, calls, comments, documents, updates, costs, loading };
}

// Getters (always current)
export function getStoreProjects() { return projects; }
export function getStoreCalls() { return calls; }
export function getStoreComments() { return comments; }
export function getStoreDocuments() { return documents; }
export function getStoreStages() { return stages; }
export function getStoreUpdates() { return updates; }
export function getStoreCosts() { return costs; }
export function getStorePayments() { return payments; }

// Re-export selectors from dedicated module
export {
  getProjectStages, getProjectProgress, getProjectUpdates,
  getProjectDocuments, getProjectCalls, getProjectCosts,
  getUpdateComments, getProjectTimeline, getProjectSpent,
} from './projectSelectors';

// Legacy local mutations, kept for backward compat but prefer useSupabaseMutations hooks
export function updateStageStatus(stageId: string, status: Stage['status']) {
  stages = stages.map((s) => (s.id === stageId ? { ...s, status } : s));
  emit();
}

export function updateProject(id: string, data: Partial<Omit<Project, 'id'>>) {
  projects = projects.map((p) => (p.id === id ? { ...p, ...data } : p));
  emit();
}

export function deleteProject(id: string) {
  projects = projects.filter((p) => p.id !== id);
  emit();
}

export function addProject(data: {
  name: string; clientId: string; description: string; address: string;
  startDate: string; deadline: string; budget: number; status: Project['status'];
}) {
  const id = crypto.randomUUID();
  const stageId = crypto.randomUUID();
  const newProject: Project = {
    id, name: data.name, clientId: data.clientId, status: data.status,
    currentStageId: stageId, startDate: data.startDate, deadline: data.deadline,
    budget: data.budget, spent: 0, description: data.description, address: data.address,
  };
  const newStage: Stage = {
    id: stageId, projectId: id, name: 'Planejamento', order: 1,
    status: 'in_progress', leaderId: 't1', memberIds: [],
    startDate: data.startDate, endDate: data.deadline, progress: 0,
  };
  stages = [...stages, newStage];
  projects = [newProject, ...projects];
  emit();
  return newProject;
}

export function addCall(data: { projectId: string; title: string; date: string; notes?: string }) {
  const newCall: Call = {
    id: crypto.randomUUID(), projectId: data.projectId, title: data.title,
    date: data.date, status: 'scheduled', attendees: [], notes: data.notes,
  };
  calls = [newCall, ...calls];
  emit();
  return newCall;
}

export function addComment(data: { updateId: string; content: string; authorName?: string }) {
  const newComment: Comment = {
    id: crypto.randomUUID(), updateId: data.updateId, content: data.content,
    authorId: 'c1', authorName: data.authorName || 'Ricardo Almeida',
    createdAt: new Date().toISOString(),
  };
  comments = [...comments, newComment];
  emit();
  return newComment;
}

export function addStage(data: {
  projectId: string; name: string; leaderId: string; startDate: string; endDate: string;
}) {
  const existing = stages.filter(s => s.projectId === data.projectId);
  const order = existing.length + 1;
  const newStage: Stage = {
    id: crypto.randomUUID(), projectId: data.projectId, name: data.name, order,
    status: 'pending', leaderId: data.leaderId, memberIds: [],
    startDate: data.startDate, endDate: data.endDate, progress: 0,
  };
  stages = [...stages, newStage];
  emit();
  return newStage;
}

export function addCost(data: {
  projectId: string; description: string; amount: number;
  category: Cost['category']; date: string; status: Cost['status'];
  vendor?: string; stageId?: string;
}) {
  const newCost: Cost = {
    id: crypto.randomUUID(), projectId: data.projectId, description: data.description,
    amount: data.amount, category: data.category, date: data.date,
    status: data.status, vendor: data.vendor, stageId: data.stageId,
  };
  costs = [...costs, newCost];
  emit();
  return newCost;
}

export function addDocument(data: {
  projectId: string; name: string; type: ProjectDocument['type']; file: File;
}) {
  const url = URL.createObjectURL(data.file);
  const size = data.file.size < 1024 * 1024
    ? `${(data.file.size / 1024).toFixed(0)} KB`
    : `${(data.file.size / (1024 * 1024)).toFixed(1)} MB`;
  const newDoc: ProjectDocument = {
    id: crypto.randomUUID(), projectId: data.projectId, name: data.name, type: data.type,
    url, size, uploadedAt: new Date().toISOString().slice(0, 10), uploadedBy: 'c1',
  };
  documents = [newDoc, ...documents];
  emit();
  return newDoc;
}
